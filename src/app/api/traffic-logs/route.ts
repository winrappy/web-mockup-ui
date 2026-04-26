import { NextResponse } from 'next/server'

import { appendTrafficLog, clearTrafficLogs, readTrafficLogs } from '@/lib/local-mock/server-store'

export async function GET() {
  const logs = await readTrafficLogs()
  return NextResponse.json(logs)
}

export async function POST(request: Request) {
  const payload = await request.json()
  const logs = await appendTrafficLog(payload)
  return NextResponse.json(logs)
}

export async function DELETE() {
  await clearTrafficLogs()
  return NextResponse.json({ ok: true })
}
