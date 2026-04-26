'use client'

export const API_METHODS = ['GET', 'POST', 'PUT', 'DELETE'] as const

export type ApiMethod = (typeof API_METHODS)[number]

export type PathRule = {
  id: string
  name: string
  method: ApiMethod
  path: string
  enabled: boolean
  mockData: MockDataRule[]
}

export type MockDataRule = {
  id: string
  name: string
  enabled: boolean
  statusCode: number
  contentType: string
  responseBody: string
  delayMs: number
}

export type HostRule = {
  id: string
  host: string
  enabled: boolean
  paths: PathRule[]
}

export type MockStore = {
  enabled: boolean
  hosts: HostRule[]
}

export const STORAGE_KEY = 'local-mock-control-center/v1'

export const defaultStore: MockStore = {
  enabled: true,
  hosts: [],
}

export const sampleResponse = JSON.stringify(
  {
    message: 'Mock response from local UI',
    data: { status: 'ok' },
  },
  null,
  2,
)

export function uid() {
  return Math.random().toString(36).slice(2, 11)
}

export function createDefaultMockData(enabled = true, name = 'Mock Data'): MockDataRule {
  return {
    id: uid(),
    name,
    enabled,
    statusCode: 200,
    contentType: 'application/json',
    responseBody: sampleResponse,
    delayMs: 0,
  }
}

export function toggleExpandedId(ids: string[], id: string, isOpen: boolean) {
  if (isOpen) {
    return ids.includes(id) ? ids : [...ids, id]
  }

  return ids.filter((item) => item !== id)
}

export function normalizeSingleEnabledMockData(mockData: MockDataRule[]) {
  let hasEnabled = false

  return mockData.map((item) => {
    const shouldEnable = item.enabled && !hasEnabled

    if (shouldEnable) {
      hasEnabled = true
    }

    return { ...item, enabled: shouldEnable }
  })
}

export function normalizeHost(value: string) {
  const trimmed = value.trim().toLowerCase()
  if (!trimmed) return ''

  try {
    const url =
      trimmed.startsWith('http://') || trimmed.startsWith('https://')
        ? new URL(trimmed)
        : new URL(`https://${trimmed}`)
    return url.host
  } catch {
    return trimmed.replace(/^https?:\/\//, '').split('/')[0]
  }
}

export function normalizePath(value: string) {
  const trimmed = value.trim()
  if (!trimmed) return '/'
  if (trimmed.startsWith('/')) return trimmed
  return `/${trimmed}`
}

export function normalizeMethod(value?: string): ApiMethod {
  const normalized = value?.trim().toUpperCase()
  return API_METHODS.includes(normalized as ApiMethod) ? (normalized as ApiMethod) : 'GET'
}

function toWildcardRegex(pattern: string) {
  const escaped = pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*')
  return new RegExp(`^${escaped}$`)
}

export function isPathMatched(rulePath: string, currentPath: string) {
  const normalizedRule = normalizePath(rulePath)
  const normalizedCurrent = normalizePath(currentPath)

  if (normalizedRule.includes('*')) {
    return toWildcardRegex(normalizedRule).test(normalizedCurrent)
  }

  return normalizedRule === normalizedCurrent
}

export function normalizeStore(input: unknown): MockStore {
  const parsed = input as {
      enabled?: boolean
      hosts?: Array<{
        id?: string
        host?: string
        enabled?: boolean
        paths?: Array<{
          id?: string
          path?: string
          method?: string
          enabled?: boolean
          name?: string
          statusCode?: number
          contentType?: string
          responseBody?: string
          delayMs?: number
          mockData?: Array<{
            id?: string
            name?: string
            enabled?: boolean
            statusCode?: number
            contentType?: string
            responseBody?: string
            delayMs?: number
          }>
        }>
      }>
  }

  if (!parsed || !Array.isArray(parsed.hosts)) return defaultStore

  const normalizedHosts: HostRule[] = parsed.hosts
    .filter((host) => typeof host?.host === 'string' && host.host.trim())
    .map((host) => ({
      id: host.id || uid(),
      host: normalizeHost(host.host || ''),
      enabled: host.enabled ?? true,
      paths: (host.paths || []).map((path) => {
        const normalizedPathValue = normalizePath(path.path || '/')
        const normalizedMockData: MockDataRule[] = Array.isArray(path.mockData)
          ? path.mockData.map((data) => ({
              id: data.id || uid(),
              name: data.name || 'Mock Data',
              enabled: data.enabled ?? true,
              statusCode: data.statusCode ?? 200,
              contentType: data.contentType || 'application/json',
              responseBody: data.responseBody || sampleResponse,
              delayMs: data.delayMs ?? 0,
            }))
          : [
              {
                id: uid(),
                name: 'Mock Data',
                enabled: true,
                statusCode: path.statusCode ?? 200,
                contentType: path.contentType || 'application/json',
                responseBody: path.responseBody || sampleResponse,
                delayMs: path.delayMs ?? 0,
              },
            ]

        return {
          id: path.id || uid(),
          name: path.name || normalizedPathValue,
          method: normalizeMethod(path.method),
          path: normalizedPathValue,
          enabled: path.enabled ?? true,
          mockData: normalizeSingleEnabledMockData(normalizedMockData),
        }
      }),
    }))

  return {
    enabled: parsed.enabled ?? true,
    hosts: normalizedHosts,
  }
}

export function loadStoreFromStorage(): MockStore {
  if (typeof window === 'undefined') return defaultStore

  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return defaultStore

    return normalizeStore(JSON.parse(raw))
  } catch {
    return defaultStore
  }
}
