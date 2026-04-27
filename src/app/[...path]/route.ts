import { appendTrafficLog, readMockStore } from '@/lib/local-mock/server-store'
import { loadNginxMappings } from '@/lib/reverse-proxy/gateway-loader'
import { isPathMatched, normalizeHost, normalizeMethod } from '@/lib/local-mock/store'

async function handleProxy(request: Request, pathSegments: string[]) {
  const url = new URL(request.url)
  const requestHost = normalizeHost(
    request.headers.get('x-local-mock-host') || request.headers.get('host') || '',
  )
  const requestMethod = normalizeMethod(request.method)
  const requestPath = `/${pathSegments.join('/')}`
  const requestUrl = `${requestPath}${url.search}`
  const store = await readMockStore()
  const directUpstream = request.headers.get('x-gateway-upstream')

  const configuredHost = store.hosts.find((host) => normalizeHost(host.host) === requestHost)

  if (store.enabled && configuredHost?.enabled) {
    const matchedHost = configuredHost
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
        occurredAt: new Date().toISOString(),
        outcome: 'mock',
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

  const nginxMappings = await loadNginxMappings()
  const mappedGateway = nginxMappings.find((mapping) => normalizeHost(mapping.serverName) === requestHost)

  if (!mappedGateway) {
    await appendTrafficLog({
      id: crypto.randomUUID(),
      method: requestMethod,
      occurredAt: new Date().toISOString(),
      outcome: 'no-match',
      rule: 'No matching mock host or nginx mapping',
      source: 'server',
      statusCode: 502,
      timestamp: new Date().toLocaleTimeString(),
      url: `http://${requestHost}${requestUrl}`,
    })

    return new Response(`No nginx gateway mapping found for host: ${requestHost}`, {
      status: 502,
      headers: {
        'content-type': 'text/plain; charset=utf-8',
      },
    })
  }

  const upstreamBaseUrl = directUpstream || mappedGateway.proxyPass
  const upstreamUrl = new URL(requestUrl, upstreamBaseUrl).toString()

  const proxyHeaders = new Headers(request.headers)
  proxyHeaders.set('host', requestHost)
  proxyHeaders.set('x-forwarded-host', requestHost)
  proxyHeaders.set('x-forwarded-proto', request.headers.get('x-local-mock-proto') || 'http')
  proxyHeaders.delete('x-local-mock-host')
  proxyHeaders.delete('x-local-mock-proto')
  proxyHeaders.delete('x-gateway-upstream')

  const upstreamResponse = await fetch(upstreamUrl, {
    method: request.method,
    headers: proxyHeaders,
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
