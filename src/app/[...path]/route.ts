import { appendTrafficLog, readMockStore } from '@/lib/local-mock/server-store'
import { isPathMatched, normalizeHost, normalizeMethod } from '@/lib/local-mock/store'

async function handleProxy(request: Request, pathSegments: string[]) {
  const url = new URL(request.url)
  const requestHost = normalizeHost(request.headers.get('host') || '')
  const requestMethod = normalizeMethod(request.method)
  const requestPath = `/${pathSegments.join('/')}`
  const requestUrl = `${requestPath}${url.search}`
  const store = await readMockStore()

  if (store.enabled) {
    const matchedHost = store.hosts.find(
      (host) => host.enabled && normalizeHost(host.host) === requestHost,
    )
    const matchedPath = matchedHost?.paths.find(
      (pathRule) =>
        pathRule.enabled &&
        pathRule.method === requestMethod &&
        isPathMatched(pathRule.path, requestPath),
    )
    const matchedData = matchedPath?.mockData.find((data) => data.enabled)

    if (matchedHost && matchedPath && matchedData) {
      await appendTrafficLog({
        id: crypto.randomUUID(),
        method: requestMethod,
        rule: `${matchedHost.host}${matchedPath.path}`,
        source: 'server',
        statusCode: matchedData.statusCode,
        timestamp: new Date().toLocaleTimeString(),
        url: `http://${requestHost}${requestUrl}`,
      })

      if (matchedData.delayMs > 0) {
        await new Promise((resolve) => setTimeout(resolve, matchedData.delayMs))
      }

      return new Response(matchedData.responseBody, {
        status: matchedData.statusCode,
        headers: {
          'content-type': matchedData.contentType,
          'x-local-mock': 'true',
          'x-local-mock-rule': `${matchedHost.host}${matchedPath.path}`,
        },
      })
    }
  }

  const upstreamUrl = `http://${requestHost}${requestUrl}`
  const upstreamResponse = await fetch(upstreamUrl, {
    method: request.method,
    headers: new Headers(request.headers),
    body: request.method === 'GET' || request.method === 'DELETE' ? undefined : await request.text(),
    redirect: 'manual',
  })

  return new Response(upstreamResponse.body, {
    status: upstreamResponse.status,
    statusText: upstreamResponse.statusText,
    headers: upstreamResponse.headers,
  })
}

export const dynamic = 'force-dynamic'

export async function GET(request: Request, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params
  return handleProxy(request, path)
}

export async function POST(request: Request, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params
  return handleProxy(request, path)
}

export async function PUT(request: Request, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params
  return handleProxy(request, path)
}

export async function DELETE(request: Request, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params
  return handleProxy(request, path)
}
