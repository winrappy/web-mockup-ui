import { NextResponse } from 'next/server'
import { loadNginxMappings, saveNginxMappings } from '@/lib/reverse-proxy/gateway-loader'

export async function GET() {
  try {
    const mappings = await loadNginxMappings()
    return NextResponse.json(mappings)
  } catch {
    return NextResponse.json([], { status: 404 })
  }
}

export async function PUT(request: Request) {
  try {
    const payload = await request.json()
    const mappings = Array.isArray(payload?.mappings) ? payload.mappings : []
    const normalized = mappings
      .map((mapping) => {
        const serverName = String(mapping?.serverName || '').trim()
        const port = String(mapping?.port || '').trim()

        if (!serverName || !port) return null

        return {
          proxyPass: `http://host.docker.internal:${port}`,
          serverName,
        }
      })
      .filter((mapping): mapping is { proxyPass: string; serverName: string } => mapping !== null)

    const savedMappings = await saveNginxMappings(normalized)
    return NextResponse.json(savedMappings)
  } catch {
    return NextResponse.json({ error: 'Unable to save nginx mappings' }, { status: 400 })
  }
}
