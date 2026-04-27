'use client'

import { type ComponentType, useEffect, useMemo, useRef, useState } from 'react'
import { Check, ChevronRight, ClipboardCopy, FlaskConical, Plus, Search, Trash2 } from 'lucide-react'

import { RulesEditor } from '@/components/local-mock/rules-editor'
import { HostMappingPanel, NginxHostMapping } from '@/components/reverse-proxy/host-mapping-panel'
import { TrafficLogPanel } from '@/components/reverse-proxy/traffic-log-panel'
import { SidePanel } from '@/components/local-mock/side-panel'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardHeader,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import type { TrafficLogEntry } from '@/lib/local-mock/server-store'
import {
  API_METHODS,
  ApiMethod,
  createDefaultMockData,
  defaultStore,
  HostRule,
  isPathMatched,
  MockStore,
  normalizeStore,
  normalizeHost,
  normalizeMethod,
  normalizePath,
  toggleExpandedId,
  uid,
} from '@/lib/local-mock/store'

type TestPreset = {
  hostId: string
  hostLabel: string
  methodLabel: string
  pathId: string
  pathValue: string
  dataId: string
  dataLabel: string
  id: string
  url: string
}

type TestResult = {
  body: string
  error?: string
  headers: Array<[string, string]>
  mocked: boolean
  responseTimeMs: number | null
  status: number | null
}

function normalizeTestResult(result: TestResult | null): TestResult | null {
  if (!result) return null

  return {
    ...result,
    headers: Array.isArray(result.headers) ? result.headers : [],
    responseTimeMs: result.responseTimeMs ?? null,
    status: result.status ?? null,
  }
}

type PanelButtonProps = {
  active: boolean
  icon: ComponentType<{ className?: string }>
  label: string
  onClick: () => void
  tone: 'amber' | 'cyan' | 'violet'
}

const panelButtonStyles: Record<PanelButtonProps['tone'], string> = {
  amber:
    'border-amber-300/70 bg-gradient-to-br from-white/86 via-amber-100/82 to-orange-100/78 text-amber-950 hover:border-amber-400 hover:from-amber-50 hover:to-orange-100',
  cyan:
    'border-cyan-300/70 bg-gradient-to-br from-white/86 via-cyan-100/82 to-sky-100/78 text-cyan-950 hover:border-cyan-400 hover:from-cyan-50 hover:to-sky-100',
  violet:
    'border-violet-300/70 bg-gradient-to-br from-white/86 via-violet-100/82 to-fuchsia-100/78 text-violet-950 hover:border-violet-400 hover:from-violet-50 hover:to-fuchsia-100',
}

function PanelButton({ active, icon: Icon, label, onClick, tone }: PanelButtonProps) {
  return (
    <Button
      onClick={onClick}
      variant="outline"
      className={`group h-auto min-w-[168px] justify-between rounded-2xl border px-4 py-2.5 shadow-[0_12px_34px_-20px_rgba(15,23,42,0.55)] transition-all duration-200 hover:-translate-y-0.5 ${panelButtonStyles[tone]} ${
        active ? 'ring-2 ring-white/70' : ''
      }`}
    >
      <span className="flex items-center gap-3">
        <span className="flex size-8 items-center justify-center rounded-xl bg-white/75 shadow-sm">
          <Icon className="size-4" />
        </span>
        <span className="text-left">
          <span className="block text-sm font-bold">{label}</span>
          {active ? (
            <span className="block text-[11px] font-semibold uppercase tracking-[0.28em] text-current/55">
              Open
            </span>
          ) : null}
        </span>
      </span>
      <ChevronRight
        className={`size-4 transition-transform duration-200 ${active ? 'rotate-90' : 'group-hover:translate-x-0.5'}`}
      />
    </Button>
  )
}

export default function Page() {
  const [nginxMappings, setNginxMappings] = useState<NginxHostMapping[]>([])
  const [activeWorkspaceTab, setActiveWorkspaceTab] = useState<'mock' | 'gateway'>('mock')

  const loadNginxMappings = () =>
    fetch('/api/nginx-mapping', { cache: 'no-store' })
      .then((res) => res.json())
      .then((data) => setNginxMappings(Array.isArray(data) ? data : []))
      .catch(() => setNginxMappings([]))

  useEffect(() => {
    void loadNginxMappings()
  }, [])

  const saveNginxMappings = async (mappings: Array<{ port: string; serverName: string }>) => {
    const response = await fetch('/api/nginx-mapping', {
      method: 'PUT',
      headers: {
        'content-type': 'application/json',
      },
      body: JSON.stringify({ mappings }),
    })

    const data = await response.json()
    setNginxMappings(Array.isArray(data) ? data : [])
  }
  const [store, setStore] = useState<MockStore>(defaultStore)
  const [hasLoadedStore, setHasLoadedStore] = useState(false)
  const [hostInput, setHostInput] = useState('')
  const [isHostPanelOpen, setIsHostPanelOpen] = useState(false)
  const [isTestPanelOpen, setIsTestPanelOpen] = useState(false)
  const [addApiPanel, setAddApiPanel] = useState<{ hostId: string } | null>(null)
  const [newApiPath, setNewApiPath] = useState('')
  const [newApiMethod, setNewApiMethod] = useState<ApiMethod>('GET')
  const [addDataPanel, setAddDataPanel] = useState<{ hostId: string; pathId: string } | null>(null)
  const [newDataName, setNewDataName] = useState('')
  const [openHostIds, setOpenHostIds] = useState<string[]>([])
  const [openPathIds, setOpenPathIds] = useState<string[]>([])
  const [openDataIds, setOpenDataIds] = useState<string[]>([])

  const [testUrl, setTestUrl] = useState('https://jsonplaceholder.typicode.com/todos/1')
  const [selectedTestPresetId, setSelectedTestPresetId] = useState<string>('')
  const [testResult, setTestResult] = useState<TestResult | null>(null)
  const [isSending, setIsSending] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [trafficLogs, setTrafficLogs] = useState<TrafficLogEntry[]>([])
  const [copiedTestUrl, setCopiedTestUrl] = useState(false)

  const storeRef = useRef<MockStore>(store)
  const testOverrideRef = useRef<{ dataId: string; hostId: string; pathId: string } | null>(null)

  const getNativeFetch = () => {
    if (typeof window === 'undefined') return fetch

    const currentWindow = window as typeof window & {
      __localMockOriginalFetch?: typeof fetch
    }

    return currentWindow.__localMockOriginalFetch ?? window.fetch.bind(window)
  }

  const appendTrafficLog = async (entry: TrafficLogEntry) => {
    try {
      await getNativeFetch()('/api/traffic-logs', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
        },
        body: JSON.stringify(entry),
      })
    } catch {
      // best effort only
    }
  }

  useEffect(() => {
    let isActive = true

    const loadStore = async () => {
      try {
        const response = await getNativeFetch()('/api/mock-store', { cache: 'no-store' })
        const payload = await response.json()
        if (!isActive) return
        setStore(normalizeStore(payload))
      } catch {
        if (!isActive) return
        setStore(defaultStore)
      } finally {
        if (isActive) setHasLoadedStore(true)
      }
    }

    void loadStore()

    return () => {
      isActive = false
    }
  }, [])

  useEffect(() => {
    storeRef.current = store
  }, [store])

  useEffect(() => {
    if (!copiedTestUrl) return

    const timeoutId = window.setTimeout(() => {
      setCopiedTestUrl(false)
    }, 1200)

    return () => window.clearTimeout(timeoutId)
  }, [copiedTestUrl])

  useEffect(() => {
    if (!hasLoadedStore) return

    void getNativeFetch()('/api/mock-store', {
      method: 'PUT',
      headers: {
        'content-type': 'application/json',
      },
      body: JSON.stringify(store),
    })
  }, [hasLoadedStore, store])

  useEffect(() => {
    let isActive = true

    const loadTrafficLogs = async () => {
      try {
        const response = await getNativeFetch()('/api/traffic-logs', { cache: 'no-store' })
        const payload = await response.json()
        if (isActive) {
          setTrafficLogs(Array.isArray(payload) ? payload : [])
        }
      } catch {
        if (isActive) {
          setTrafficLogs([])
        }
      }
    }

    void loadTrafficLogs()
    const intervalId = window.setInterval(() => {
      void loadTrafficLogs()
    }, 500)

    return () => {
      isActive = false
      window.clearInterval(intervalId)
    }
  }, [])

  useEffect(() => {
    const currentWindow = window as typeof window & {
      __localMockPatched?: boolean
      __localMockOriginalFetch?: typeof fetch
    }

    if (currentWindow.__localMockPatched) return

    const originalFetch = window.fetch.bind(window)
    currentWindow.__localMockOriginalFetch = originalFetch

    window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
      const activeStore = storeRef.current
      const method =
        input instanceof Request
          ? input.method
          : (init?.method || 'GET').toUpperCase()

      const requestUrl =
        typeof input === 'string' || input instanceof URL
          ? new URL(String(input), window.location.origin)
          : new URL(input.url, window.location.origin)

      if (activeStore.enabled) {
        const matchedHost = activeStore.hosts.find(
          (host) => host.enabled && normalizeHost(host.host) === requestUrl.host.toLowerCase(),
        )

        const matchedPath = matchedHost?.paths.find(
          (pathRule) =>
            pathRule.enabled &&
            pathRule.method === normalizeMethod(method) &&
            isPathMatched(pathRule.path, requestUrl.pathname),
        )
        const override = testOverrideRef.current
        const matchedData =
          override &&
          matchedHost?.id === override.hostId &&
          matchedPath?.id === override.pathId
            ? (matchedPath?.mockData ?? []).find((data) => data.id === override.dataId)
            : (matchedPath?.mockData ?? []).find((data) => data.enabled)

        if (matchedHost && matchedPath && matchedData) {
          void appendTrafficLog({
            id: uid(),
            method,
            occurredAt: new Date().toISOString(),
            outcome: 'mock',
            rule: `${matchedHost.host}${matchedPath.path}`,
            source: 'browser',
            statusCode: matchedData.statusCode,
            timestamp: new Date().toLocaleTimeString(),
            url: requestUrl.toString(),
          })

          if (matchedData.delayMs > 0) {
            await new Promise((resolve) => {
              setTimeout(resolve, matchedData.delayMs)
            })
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

      return originalFetch(input, init)
    }

    currentWindow.__localMockPatched = true
  }, [])

  const testPresets = useMemo<TestPreset[]>(
    () =>
      store.hosts.flatMap((host) =>
        host.paths.flatMap((pathRule) =>
          pathRule.mockData
            .filter((dataRule) => dataRule.enabled)
            .map((dataRule) => ({
            hostId: host.id,
            hostLabel: host.host,
            methodLabel: pathRule.method,
            pathId: pathRule.id,
            pathValue: normalizePath(pathRule.path),
            dataId: dataRule.id,
            dataLabel: dataRule.name || 'Mock Data',
            id: `${host.id}:${pathRule.id}:${dataRule.id}`,
            url: `https://${host.host}${normalizePath(pathRule.path)}`,
            })),
        ),
      ),
    [store.hosts],
  )

  const selectedTestPreset = useMemo(
    () => testPresets.find((preset) => preset.id === selectedTestPresetId) ?? null,
    [selectedTestPresetId, testPresets],
  )
  const normalizedTestResult = useMemo(() => normalizeTestResult(testResult), [testResult])

  const filteredHosts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    if (!query) return store.hosts

    return store.hosts
      .map((host) => {
        const hostMatch = host.host.toLowerCase().includes(query)

        const nextPaths = host.paths
          .map((path) => {
            const pathMatch =
              path.name.toLowerCase().includes(query) ||
              path.path.toLowerCase().includes(query) ||
              path.method.toLowerCase().includes(query)

            const matchedMockData = path.mockData.filter((data) =>
              data.name.toLowerCase().includes(query),
            )

            if (hostMatch || pathMatch) {
              return path
            }

            if (matchedMockData.length > 0) {
              return {
                ...path,
                mockData: matchedMockData,
              }
            }

            return null
          })
          .filter((path): path is HostRule['paths'][number] => path !== null)

        if (hostMatch) {
          return host
        }

        if (nextPaths.length > 0) {
          return {
            ...host,
            paths: nextPaths,
          }
        }

        return null
      })
      .filter((host): host is HostRule => host !== null)
  }, [searchQuery, store.hosts])

  const addHost = () => {
    const normalized = normalizeHost(hostInput)
    if (!normalized) return

    const exists = store.hosts.some((h) => normalizeHost(h.host) === normalized)
    if (exists) return

    const newHostId = uid()

    setStore((prev) => ({
      ...prev,
      hosts: [
        ...prev.hosts,
        {
          id: newHostId,
          host: normalized,
          enabled: true,
          paths: [],
        },
      ],
    }))

    setOpenHostIds((prev) => toggleExpandedId(prev, newHostId, true))

    setHostInput('')
  }

  const openAddApiPanel = (hostId: string) => {
    const host = store.hosts.find((item) => item.id === hostId)
    if (!host) return
    const index = host.paths.length + 1
    setNewApiPath(`/api/new-path-${index}`)
    setNewApiMethod('GET')
    setAddApiPanel({ hostId })
  }

  const addPathFromPanel = () => {
    if (!addApiPanel) return
    const { hostId } = addApiPanel
    const normalizedPath = normalizePath(newApiPath)
    if (!normalizedPath) return

    const newPathId = uid()

    setStore((prev) => ({
      ...prev,
      hosts: prev.hosts.map((host) => {
        if (host.id !== hostId) return host
        return {
          ...host,
          paths: [
            ...host.paths,
            {
              id: newPathId,
              name: normalizedPath,
              method: newApiMethod,
              path: normalizedPath,
              enabled: true,
              mockData: [createDefaultMockData(true)],
            },
          ],
        }
      }),
    }))

    setOpenHostIds((prev) => toggleExpandedId(prev, hostId, true))
    setOpenPathIds((prev) => toggleExpandedId(prev, newPathId, true))
    setAddApiPanel(null)
  }

  const openAddDataPanel = (hostId: string, pathId: string) => {
    const host = store.hosts.find((item) => item.id === hostId)
    const pathRule = host?.paths.find((item) => item.id === pathId)
    if (!pathRule) return
    const index = pathRule.mockData.length + 1
    setNewDataName(`Mock Data ${index}`)
    setAddDataPanel({ hostId, pathId })
  }

  const addMockDataFromPanel = () => {
    if (!addDataPanel) return
    const { hostId, pathId } = addDataPanel
    const nextDataId = uid()
    const dataName = newDataName.trim() || 'Mock Data'

    updateHost(hostId, (host) => ({
      ...host,
      paths: host.paths.map((pathRule) =>
        pathRule.id === pathId
          ? {
              ...pathRule,
              mockData: [
                ...pathRule.mockData,
                {
                  ...createDefaultMockData(false, dataName),
                  id: nextDataId,
                },
              ],
            }
          : pathRule,
      ),
    }))

    setOpenHostIds((prev) => toggleExpandedId(prev, hostId, true))
    setOpenPathIds((prev) => toggleExpandedId(prev, pathId, true))
    setOpenDataIds((prev) => toggleExpandedId(prev, nextDataId, true))
    setAddDataPanel(null)
  }

  const updateHost = (hostId: string, updater: (host: HostRule) => HostRule) => {
    setStore((prev) => ({
      ...prev,
      hosts: prev.hosts.map((host) => (host.id === hostId ? updater(host) : host)),
    }))
  }

  const updatePath = (
    hostId: string,
    pathId: string,
    updater: (path: HostRule['paths'][number]) => HostRule['paths'][number],
  ) => {
    updateHost(hostId, (host) => ({
      ...host,
      paths: host.paths.map((path) => (path.id === pathId ? updater(path) : path)),
    }))
  }

  const updateMockData = (
    hostId: string,
    pathId: string,
    dataId: string,
    updater: (data: HostRule['paths'][number]['mockData'][number]) => HostRule['paths'][number]['mockData'][number],
  ) => {
    updatePath(hostId, pathId, (path) => ({
      ...path,
      mockData: path.mockData.map((data) => (data.id === dataId ? updater(data) : data)),
    }))
  }

  const removeHost = (hostId: string) => {
    setStore((prev) => ({
      ...prev,
      hosts: prev.hosts.filter((host) => host.id !== hostId),
    }))

    setOpenHostIds((prev) => prev.filter((id) => id !== hostId))
  }

  const removePath = (hostId: string, pathId: string) => {
    updateHost(hostId, (host) => ({ ...host, paths: host.paths.filter((path) => path.id !== pathId) }))

    setOpenPathIds((prev) => prev.filter((id) => id !== pathId))
  }

  const setExclusiveMockDataEnabled = (
    hostId: string,
    pathId: string,
    dataId: string,
    checked: boolean,
  ) => {
    updatePath(hostId, pathId, (pathRule) => ({
      ...pathRule,
      mockData: pathRule.mockData.map((data) =>
        checked
          ? { ...data, enabled: data.id === dataId }
          : data.id === dataId
            ? { ...data, enabled: false }
            : data,
      ),
    }))
  }

  const removeMockData = (hostId: string, pathId: string, dataId: string) => {
    updatePath(hostId, pathId, (pathRule) => ({
      ...pathRule,
      mockData: pathRule.mockData.filter((data) => data.id !== dataId),
    }))

    setOpenDataIds((prev) => prev.filter((id) => id !== dataId))
  }

  const sendTest = async () => {
    const target = testUrl.trim()
    if (!target) return

    setIsSending(true)
    try {
      const startedAt = performance.now()
      const parsedTarget = new URL(target)
      const gatewayUrl = `${parsedTarget.pathname}${parsedTarget.search}`
      const requestMethod = selectedTestPreset?.methodLabel ?? 'GET'

      if (selectedTestPreset) {
        testOverrideRef.current = {
          dataId: selectedTestPreset.dataId,
          hostId: selectedTestPreset.hostId,
          pathId: selectedTestPreset.pathId,
        }
      }

      const response = await fetch(gatewayUrl, {
        method: requestMethod,
        headers: {
          'x-local-mock-host': parsedTarget.hostname,
          'x-local-mock-proto': parsedTarget.protocol.replace(':', ''),
        },
      })
      const text = await response.text()
      const responseTimeMs = Math.round(performance.now() - startedAt)
      const isMocked = response.headers.get('x-local-mock') === 'true'
      setTestResult({
        body: text.slice(0, 1000),
        headers: Array.from(response.headers.entries()),
        mocked: isMocked,
        responseTimeMs,
        status: response.status,
      })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'request failed'
      setTestResult({
        body: '',
        error: message,
        headers: [],
        mocked: false,
        responseTimeMs: null,
        status: null,
      })
    } finally {
      testOverrideRef.current = null
      setIsSending(false)
    }
  }

  const openTestRequestForSelection = (
    hostId: string,
    pathId: string,
    dataId?: string,
  ) => {
    const host = store.hosts.find((item) => item.id === hostId)
    const pathRule = host?.paths.find((item) => item.id === pathId)
    if (!host || !pathRule) return

    let selectedDataId = dataId;
    if (!selectedDataId) {
      // ถ้าไม่ได้ระบุ dataId ให้เลือก mock data ตัวแรกที่ enabled
      const enabledData = pathRule.mockData.find((data) => data.enabled)
      selectedDataId = enabledData?.id
    }

    setTestUrl(`https://${host.host}${normalizePath(pathRule.path)}`)
    setSelectedTestPresetId(selectedDataId ? `${hostId}:${pathId}:${selectedDataId}` : '')
    setIsTestPanelOpen(true)
  }

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_10%_20%,#ffe7a3_0,#ffd4c9_26%,#ffc6d8_44%,#d6dcff_70%,#c7f7e6_100%)] p-4 md:p-8">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-5">
        <section className="relative overflow-hidden rounded-[2rem] px-6 py-8 sm:px-8 sm:py-10">
          <div
            className={`absolute inset-0 transition-all ${
              store.enabled
                ? 'bg-[radial-gradient(circle_at_top_left,rgba(255,255,255,0.92),rgba(255,255,255,0.26)_38%,rgba(16,185,129,0.22)_72%,rgba(5,150,105,0.3))]'
                : 'bg-[radial-gradient(circle_at_top_left,rgba(255,255,255,0.92),rgba(255,255,255,0.24)_38%,rgba(248,113,113,0.2)_72%,rgba(220,38,38,0.28))]'
            }`}
          />
          <div className="absolute inset-x-8 bottom-0 h-px bg-white/60" />

          <div className="relative flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl space-y-3">
              <h1 className="max-w-3xl text-4xl font-black leading-none text-zinc-950 sm:text-6xl">
                Local Mock Response Control Center
              </h1>
            </div>

            <div
              className={`flex min-h-[220px] w-full max-w-sm flex-col justify-between rounded-[2rem] border px-6 py-6 shadow-[0_24px_80px_-28px_rgba(15,23,42,0.45)] backdrop-blur-sm transition-all ${
                store.enabled
                  ? 'border-emerald-500/45 bg-white/58 text-emerald-950'
                  : 'border-red-500/40 bg-white/52 text-red-950'
              }`}
            >
              <div className="space-y-3">
                <div
                  className={`inline-flex w-fit rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-[0.28em] ${
                    store.enabled ? 'bg-emerald-600 text-white' : 'bg-red-600 text-white'
                  }`}
                >
                  {store.enabled ? 'Live' : 'Paused'}
                </div>
                <div className="space-y-1">
                  <p className="text-3xl font-black leading-tight">
                    {store.enabled ? 'Responses active' : 'Responses paused'}
                  </p>
                </div>
              </div>

              <div
                className={`flex items-center justify-between rounded-[1.5rem] border px-5 py-4 ${
                  store.enabled ? 'border-emerald-400/40 bg-emerald-500/10' : 'border-red-400/40 bg-red-500/10'
                }`}
              >
                <div className="space-y-1">
                  <p className="text-xs font-semibold uppercase tracking-[0.3em] text-current/60">Mock Responses</p>
                  <p className="text-base font-bold">
                    {store.enabled ? 'ON' : 'OFF'}
                  </p>
                </div>
                <Switch
                  className="h-9 w-18 data-[state=checked]:bg-emerald-600 data-[state=unchecked]:bg-red-500 [&_[data-slot=switch-thumb]]:size-7 [&_[data-slot=switch-thumb][data-state=checked]]:translate-x-9"
                  checked={store.enabled}
                  onCheckedChange={(checked) =>
                    setStore((prev) => ({
                      ...prev,
                      enabled: checked,
                    }))
                  }
                />
              </div>
            </div>
          </div>
        </section>

        <div className="grid grid-cols-1 gap-5">
          <Tabs
            value={activeWorkspaceTab}
            onValueChange={(value) => setActiveWorkspaceTab(value as 'mock' | 'gateway')}
            className="gap-5"
          >
            <div className="flex justify-start">
              <TabsList className="h-auto rounded-2xl bg-white/78 p-1 shadow-[0_18px_40px_-28px_rgba(15,23,42,0.45)]">
                <TabsTrigger value="mock" className="rounded-xl px-4 py-2.5">
                  Mock Workspace
                </TabsTrigger>
                <TabsTrigger value="gateway" className="rounded-xl px-4 py-2.5">
                  Reverse Proxy
                </TabsTrigger>
              </TabsList>
            </div>

            <TabsContent value="mock">
              <Card className="border-black/10 bg-white/88 shadow-xl backdrop-blur-md">
                <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="w-full max-w-md">
                <div className="flex items-center gap-3 rounded-2xl border border-white/70 bg-white/78 px-4 py-3 shadow-[0_18px_40px_-28px_rgba(15,23,42,0.45)]">
                  <Search className="size-4 text-zinc-500" />
                  <Input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search host, API path, or mock data"
                    className="h-auto rounded-xl border border-zinc-200/80 bg-white px-3 py-2 shadow-sm focus-visible:border-cyan-300 focus-visible:ring-2 focus-visible:ring-cyan-200"
                  />
                </div>
                  </div>
                  <div className="grid w-full gap-3 sm:w-auto sm:grid-cols-2">
                    <PanelButton
                      active={isHostPanelOpen}
                      icon={Plus}
                      label="Add Host"
                      tone="amber"
                      onClick={() => setIsHostPanelOpen((prev) => !prev)}
                    />
                    <PanelButton
                      active={isTestPanelOpen}
                      icon={FlaskConical}
                      label="Test Request"
                      tone="cyan"
                      onClick={() => setIsTestPanelOpen((prev) => !prev)}
                    />
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <RulesEditor
                    hosts={filteredHosts}
                    openDataIds={openDataIds}
                    openHostIds={openHostIds}
                    openPathIds={openPathIds}
                    onAddMockData={openAddDataPanel}
                    onAddPath={openAddApiPanel}
                    onDataContentTypeChange={(hostId, pathId, dataId, value) =>
                      updateMockData(hostId, pathId, dataId, (data) => ({ ...data, contentType: value }))
                    }
                    onDataDelayChange={(hostId, pathId, dataId, value) =>
                      updateMockData(hostId, pathId, dataId, (data) => ({
                        ...data,
                        delayMs: Number.isNaN(value) ? 0 : value,
                      }))
                    }
                    onDataNameChange={(hostId, pathId, dataId, value) =>
                      updateMockData(hostId, pathId, dataId, (data) => ({ ...data, name: value }))
                    }
                    onDataResponseChange={(hostId, pathId, dataId, value) =>
                      updateMockData(hostId, pathId, dataId, (data) => ({ ...data, responseBody: value }))
                    }
                    onDataStatusCodeChange={(hostId, pathId, dataId, value) =>
                      updateMockData(hostId, pathId, dataId, (data) => ({
                        ...data,
                        statusCode: Number.isNaN(value) ? 200 : value,
                      }))
                    }
                    onHostNameChange={(hostId, value) => {
                      const nextHost = normalizeHost(value)
                      if (!nextHost) return
                      updateHost(hostId, (host) => ({ ...host, host: nextHost }))
                    }}
                    onPathNameChange={(hostId, pathId, value) =>
                      updatePath(hostId, pathId, (path) => {
                        const nextPath = normalizePath(value)
                        return { ...path, name: nextPath, path: nextPath }
                      })
                    }
                    onPathMethodChange={(hostId, pathId, value) =>
                      updatePath(hostId, pathId, (path) => ({ ...path, method: value }))
                    }
                    onRemoveData={removeMockData}
                    onRemoveHost={removeHost}
                    onRemovePath={removePath}
                    onToggleData={(dataId, isOpen) =>
                      setOpenDataIds((prev) => toggleExpandedId(prev, dataId, isOpen))
                    }
                    onToggleDataEnabled={setExclusiveMockDataEnabled}
                    onToggleHost={(hostId, isOpen) =>
                      setOpenHostIds((prev) => toggleExpandedId(prev, hostId, isOpen))
                    }
                    onToggleHostEnabled={(hostId, checked) =>
                      updateHost(hostId, (host) => ({ ...host, enabled: checked }))
                    }
                    onTogglePath={(pathId, isOpen) =>
                      setOpenPathIds((prev) => toggleExpandedId(prev, pathId, isOpen))
                    }
                    onTogglePathEnabled={(hostId, pathId, checked) =>
                      updatePath(hostId, pathId, (path) => ({ ...path, enabled: checked }))
                    }
                    onUseTestPath={(hostId, pathId) => openTestRequestForSelection(hostId, pathId)}
                    onUseTestMockData={(hostId, pathId, dataId) =>
                      openTestRequestForSelection(hostId, pathId, dataId)
                    }
                  />
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="gateway">
              <div className="grid gap-5 xl:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
                <HostMappingPanel mappings={nginxMappings} onSave={saveNginxMappings} />
                <TrafficLogPanel
                  logs={trafficLogs}
                  onClear={() => {
                    void getNativeFetch()('/api/traffic-logs', { method: 'DELETE' })
                    setTrafficLogs([])
                  }}
                />
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </div>

      <SidePanel
        title="Add Host"
        description="Create a new host entry for the mock list."
        isOpen={isHostPanelOpen}
        onClose={() => setIsHostPanelOpen(false)}
        colorScheme="amber"
      >
        <div className="rounded-[1.5rem] border border-amber-300/80 bg-white/88 p-3 shadow-[0_18px_38px_-26px_rgba(180,83,9,0.55)]">
          <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.24em] text-amber-900/70">
            Host
          </label>
          <Input
            value={hostInput}
            onChange={(e) => setHostInput(e.target.value)}
            placeholder="for example api.example.com"
            className="border-amber-300 bg-white shadow-sm focus-visible:ring-amber-400"
          />
        </div>
        <Button
          onClick={() => {
            addHost()
            setIsHostPanelOpen(false)
          }}
          className="w-full"
        >
          Add Host
        </Button>
      </SidePanel>

      <SidePanel
        title="Test Request"
        description="Send a request and inspect the returned mock response."
        isOpen={isTestPanelOpen}
        onClose={() => setIsTestPanelOpen(false)}
        colorScheme="cyan"
      >
        <div className="flex items-center gap-2">
          <Input
            value={selectedTestPreset ? selectedTestPreset.url : testUrl}
            onChange={(e) => setTestUrl(e.target.value)}
            placeholder="https://api.example.com/path"
            className="border-cyan-300 bg-white/80 focus-visible:ring-cyan-400"
            disabled={!!selectedTestPreset}
          />
          {selectedTestPreset ? (
            <Button
              type="button"
              variant="outline"
              className="shrink-0 border-cyan-300 bg-white/80 text-cyan-900 hover:bg-cyan-50"
              onClick={async () => {
                await navigator.clipboard.writeText(selectedTestPreset.url)
                setCopiedTestUrl(true)
              }}
            >
              {copiedTestUrl ? <Check className="size-4" /> : <ClipboardCopy className="size-4" />}
              <span>{copiedTestUrl ? 'Copied' : 'Copy URL'}</span>
            </Button>
          ) : null}
        </div>
        {selectedTestPreset ? (
          <div className="rounded-[1.75rem] border border-cyan-300/70 bg-gradient-to-br from-white/88 via-cyan-50/92 to-sky-100/82 p-4 text-cyan-950 shadow-[0_18px_36px_-24px_rgba(8,145,178,0.45)]">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0 flex-1">
                <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.28em] text-cyan-900/55">
                  Current Mock Data
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-cyan-600 px-3 py-1 text-xs font-bold text-white">
                    {selectedTestPreset.dataLabel}
                  </span>
                </div>
                <div className="mt-4 space-y-3">
                  <div className="rounded-2xl border border-cyan-200/80 bg-white/72 px-3 py-3">
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-cyan-900/45">
                        Method
                      </p>
                      <span className="inline-flex rounded-full bg-cyan-600 px-3 py-1 text-xs font-black uppercase tracking-[0.18em] text-white shadow-[0_10px_24px_-14px_rgba(8,145,178,0.9)]">
                        {selectedTestPreset.methodLabel}
                      </span>
                    </div>
                  </div>
                  <div className="rounded-2xl border border-cyan-200/80 bg-white/72 px-3 py-3">
                    <div className="flex items-start justify-between gap-3">
                      <p className="pt-0.5 text-[11px] font-semibold uppercase tracking-[0.24em] text-cyan-900/45">
                        Host
                      </p>
                      <p className="max-w-[75%] break-all text-right font-mono text-sm font-semibold text-cyan-950">
                        {selectedTestPreset.hostLabel}
                      </p>
                    </div>
                  </div>
                  <div className="rounded-2xl border border-cyan-200/80 bg-white/72 px-3 py-3">
                    <div className="flex items-start justify-between gap-3">
                      <p className="pt-0.5 text-[11px] font-semibold uppercase tracking-[0.24em] text-cyan-900/45">
                        API Path
                      </p>
                      <p className="max-w-[75%] break-all text-right font-mono text-sm font-semibold text-cyan-950">
                        {selectedTestPreset.pathValue}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
              <Button
                variant="destructive"
                size="icon"
                title="Clear mock data selection"
                onClick={() => setSelectedTestPresetId('')}
              >
                <Trash2 className="size-4" />
              </Button>
            </div>
          </div>
        ) : null}
        <Button onClick={sendTest} disabled={isSending} className="bg-cyan-600 text-white hover:bg-cyan-700">
          {isSending ? 'Sending request...' : 'Send Request'}
        </Button>
        <div className="space-y-3 rounded-[1.75rem] border border-cyan-200/80 bg-white/78 p-4 shadow-[0_18px_36px_-26px_rgba(15,23,42,0.3)]">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-bold text-cyan-950">Response</p>
            {normalizedTestResult ? (
              <div className="flex items-center gap-2">
                {normalizedTestResult.status !== null ? (
                  <span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-cyan-950">
                    {normalizedTestResult.status}
                  </span>
                ) : null}
                <span
                  className={`rounded-full px-3 py-1 text-xs font-bold ${
                    normalizedTestResult.mocked ? 'bg-emerald-600 text-white' : 'bg-zinc-200 text-zinc-700'
                  }`}
                >
                  {normalizedTestResult.mocked ? 'Mocked' : 'Live'}
                </span>
              </div>
            ) : null}
          </div>

          {normalizedTestResult ? (
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-2xl border border-cyan-200/70 bg-cyan-50/75 px-3 py-3">
                <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-cyan-900/45">
                  Headers
                </p>
                <p className="mt-1 text-sm font-semibold text-cyan-950">{normalizedTestResult.headers.length}</p>
              </div>
              <div className="rounded-2xl border border-cyan-200/70 bg-cyan-50/75 px-3 py-3">
                <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-cyan-900/45">
                  Status Code
                </p>
                <p className="mt-1 break-all text-sm font-semibold text-cyan-950">{normalizedTestResult.status ?? '-'}</p>
              </div>
              <div className="rounded-2xl border border-cyan-200/70 bg-cyan-50/75 px-3 py-3">
                <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-cyan-900/45">
                  Response Time
                </p>
                <p className="mt-1 break-all text-sm font-semibold text-cyan-950">
                  {normalizedTestResult.responseTimeMs !== null ? `${normalizedTestResult.responseTimeMs} ms` : '-'}
                </p>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-cyan-200 bg-cyan-50/55 px-4 py-6 text-sm text-cyan-900/70">
              No response yet.
            </div>
          )}

          {normalizedTestResult && !normalizedTestResult.error ? (
            <div className="rounded-2xl border border-cyan-200/70 bg-cyan-50/60 p-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-cyan-900/45">
                Headers
              </p>
              <div className="mt-3 space-y-2">
                {normalizedTestResult.headers.length > 0 ? (
                  normalizedTestResult.headers.map(([key, value]) => (
                    <div
                      key={key}
                      className="grid gap-1 rounded-xl border border-cyan-200/70 bg-white/80 px-3 py-2 sm:grid-cols-[140px_1fr]"
                    >
                      <p className="text-xs font-semibold text-cyan-900">{key}</p>
                      <p className="break-all font-mono text-xs text-cyan-950">{value}</p>
                    </div>
                  ))
                ) : (
                  <div className="rounded-xl border border-dashed border-cyan-200 bg-white/70 px-3 py-4 text-sm text-cyan-900/70">
                    No headers returned.
                  </div>
                )}
              </div>
            </div>
          ) : null}

          {normalizedTestResult?.error ? (
            <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
              {normalizedTestResult.error}
            </div>
          ) : (
            <Textarea
              value={normalizedTestResult?.body || ''}
              readOnly
              rows={12}
              className="border-cyan-200 bg-cyan-50/55 font-mono text-xs leading-6 text-cyan-950"
            />
          )}
        </div>
      </SidePanel>

      <SidePanel
        title="Add API Path"
        description="Define the name and URL path for this API endpoint."
        isOpen={addApiPanel !== null}
        onClose={() => setAddApiPanel(null)}
        colorScheme="sky"
      >
        <div className="space-y-1">
          <label className="text-xs font-medium text-sky-800">Method</label>
          <select
            value={newApiMethod}
            onChange={(e) => setNewApiMethod(normalizeMethod(e.target.value))}
            className="flex h-10 w-full rounded-md border border-sky-300 bg-white px-3 text-sm text-sky-950 outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            {API_METHODS.map((method) => (
              <option key={method} value={method}>
                {method}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1">
          <label className="text-xs font-medium text-sky-800">Path</label>
          <Input
            value={newApiPath}
            onChange={(e) => setNewApiPath(e.target.value)}
            placeholder="e.g. /api/v1/users"
            className="border-sky-300 focus-visible:ring-sky-400"
            onKeyDown={(e) => {
              if (e.key === 'Enter') addPathFromPanel()
            }}
          />
        </div>
        <Button
          onClick={addPathFromPanel}
          className="w-full bg-sky-600 hover:bg-sky-700 text-white"
        >
          Add API Path
        </Button>
      </SidePanel>

      <SidePanel
        title="Add Mock Data"
        description="Give this mock data entry a name to identify it."
        isOpen={addDataPanel !== null}
        onClose={() => setAddDataPanel(null)}
        colorScheme="emerald"
      >
        <div className="space-y-1">
          <label className="text-xs font-medium text-emerald-800">Name</label>
          <Input
            value={newDataName}
            onChange={(e) => setNewDataName(e.target.value)}
            placeholder="e.g. Success Response"
            className="border-emerald-300 focus-visible:ring-emerald-400"
            onKeyDown={(e) => {
              if (e.key === 'Enter') addMockDataFromPanel()
            }}
          />
        </div>
        <Button
          onClick={addMockDataFromPanel}
          className="w-full bg-emerald-600 hover:bg-emerald-700 text-white"
        >
          Add Mock Data
        </Button>
      </SidePanel>

    </main>
  )
}
