import { NextResponse } from 'next/server'

import { readMockStore, writeMockStore } from '@/lib/local-mock/server-store'
import { normalizeStore } from '@/lib/local-mock/store'

export async function GET() {
  const store = await readMockStore()
  return NextResponse.json(store)
}

export async function PUT(request: Request) {
  const payload = normalizeStore(await request.json())
  const store = await writeMockStore(payload)
  return NextResponse.json(store)
}
