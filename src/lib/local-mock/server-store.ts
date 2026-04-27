import { promises as fs } from 'node:fs'
import path from 'node:path'

import { defaultStore, MockStore, normalizeStore } from '@/lib/local-mock/store'

const DATA_DIR = path.join(process.cwd(), 'data')
const STORE_FILE = path.join(DATA_DIR, 'local-mock-store.json')
const TRAFFIC_LOG_FILE = path.join(DATA_DIR, 'local-mock-traffic-logs.json')
const NGINX_TRAFFIC_LOG_FILE = path.join(process.cwd(), 'gateways/logs/access.jsonl')
const MAX_TRAFFIC_LOGS = 200

export type TrafficLogEntry = {
  id: string
  method: string
  outcome: 'mock' | 'nginx' | 'no-match'
  occurredAt?: string
  source: 'browser' | 'server' | 'nginx'
  statusCode: number
  timestamp: string
  rule: string
  url: string
}

async function ensureDataDir() {
  await fs.mkdir(DATA_DIR, { recursive: true })
}

export async function readMockStore(): Promise<MockStore> {
  try {
    await ensureDataDir()
    const raw = await fs.readFile(STORE_FILE, 'utf8')
    return normalizeStore(JSON.parse(raw))
  } catch {
    return defaultStore
  }
}

export async function writeMockStore(store: MockStore): Promise<MockStore> {
  await ensureDataDir()
  const normalized = normalizeStore(store)
  await fs.writeFile(STORE_FILE, JSON.stringify(normalized, null, 2), 'utf8')
  return normalized
}

export async function readTrafficLogs(): Promise<TrafficLogEntry[]> {
  try {
    await ensureDataDir()
    const raw = await fs.readFile(TRAFFIC_LOG_FILE, 'utf8')
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export async function appendTrafficLog(entry: TrafficLogEntry): Promise<TrafficLogEntry[]> {
  await ensureDataDir()
  const logs = await readTrafficLogs()
  const nextLogs = [entry, ...logs].slice(0, MAX_TRAFFIC_LOGS)
  await fs.writeFile(TRAFFIC_LOG_FILE, JSON.stringify(nextLogs, null, 2), 'utf8')
  return nextLogs
}

export async function clearTrafficLogs(): Promise<void> {
  await ensureDataDir()
  await fs.writeFile(TRAFFIC_LOG_FILE, JSON.stringify([], null, 2), 'utf8')
  await fs.mkdir(path.dirname(NGINX_TRAFFIC_LOG_FILE), { recursive: true })
  await fs.writeFile(NGINX_TRAFFIC_LOG_FILE, '', 'utf8')
}

export async function readNginxTrafficLogs(): Promise<TrafficLogEntry[]> {
  try {
    const raw = await fs.readFile(NGINX_TRAFFIC_LOG_FILE, 'utf8')
    return raw
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line, index) => {
        const parsed = JSON.parse(line) as {
          host?: string
          method?: string
          request_uri?: string
          status?: number | string
          time?: string
          upstream?: string
        }
        const occurredAt = parsed.time ? new Date(parsed.time).toISOString() : undefined
        const timestamp = occurredAt
          ? new Date(occurredAt).toLocaleTimeString()
          : new Date().toLocaleTimeString()

        return {
          id: `nginx-${index}-${parsed.time ?? 'unknown'}`,
          method: String(parsed.method || 'GET').toUpperCase(),
          occurredAt,
          outcome: 'nginx' as const,
          rule: parsed.upstream ? `nginx -> ${parsed.upstream}` : 'nginx reverse proxy',
          source: 'nginx' as const,
          statusCode: Number(parsed.status || 0),
          timestamp,
          url: `http://${parsed.host || 'unknown'}${parsed.request_uri || '/'}`,
        }
      })
      .reverse()
      .slice(0, MAX_TRAFFIC_LOGS)
  } catch {
    return []
  }
}
