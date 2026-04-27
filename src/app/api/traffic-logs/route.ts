import { NextResponse } from 'next/server'

import {
  appendTrafficLog,
  clearTrafficLogs,
  readNginxTrafficLogs,
  readTrafficLogs,
} from '@/lib/local-mock/server-store'

export async function GET() {
  const [appLogs, nginxLogs] = await Promise.all([readTrafficLogs(), readNginxTrafficLogs()])
  const logs = [...appLogs, ...nginxLogs]
    .sort((a, b) => {
      const left = a.occurredAt ? new Date(a.occurredAt).getTime() : 0
      const right = b.occurredAt ? new Date(b.occurredAt).getTime() : 0
      return right - left
    })
    .slice(0, 200)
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
