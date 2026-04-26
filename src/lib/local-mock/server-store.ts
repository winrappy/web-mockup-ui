import { promises as fs } from 'node:fs'
import path from 'node:path'

import { defaultStore, MockStore, normalizeStore } from '@/lib/local-mock/store'

const STORE_FILE = path.join(process.cwd(), '.local-mock-store.json')
const TRAFFIC_LOG_FILE = path.join(process.cwd(), '.local-mock-traffic-logs.json')
const MAX_TRAFFIC_LOGS = 200

export type TrafficLogEntry = {
  id: string
  method: string
  timestamp: string
  rule: string
  url: string
  statusCode: number
  source: 'browser' | 'server'
}

export async function readMockStore(): Promise<MockStore> {
  try {
    const raw = await fs.readFile(STORE_FILE, 'utf8')
    return normalizeStore(JSON.parse(raw))
  } catch {
    return defaultStore
  }
}

export async function writeMockStore(store: MockStore): Promise<MockStore> {
  const normalized = normalizeStore(store)
  await fs.writeFile(STORE_FILE, JSON.stringify(normalized, null, 2), 'utf8')
  return normalized
}

export async function readTrafficLogs(): Promise<TrafficLogEntry[]> {
  try {
    const raw = await fs.readFile(TRAFFIC_LOG_FILE, 'utf8')
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export async function appendTrafficLog(entry: TrafficLogEntry): Promise<TrafficLogEntry[]> {
  const logs = await readTrafficLogs()
  const nextLogs = [entry, ...logs].slice(0, MAX_TRAFFIC_LOGS)
  await fs.writeFile(TRAFFIC_LOG_FILE, JSON.stringify(nextLogs, null, 2), 'utf8')
  return nextLogs
}

export async function clearTrafficLogs(): Promise<void> {
  await fs.writeFile(TRAFFIC_LOG_FILE, JSON.stringify([], null, 2), 'utf8')
}
