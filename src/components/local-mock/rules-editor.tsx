'use client'

import { useEffect, useState } from 'react'

import { Check, ClipboardCopy, FlaskConical, MoreHorizontal, X } from 'lucide-react'
async function copyToClipboard(text: string) {
  if (navigator?.clipboard) {
    await navigator.clipboard.writeText(text)
    return
  }

  const textarea = document.createElement('textarea')
  textarea.value = text
  document.body.appendChild(textarea)
  textarea.select()
  document.execCommand('copy')
  document.body.removeChild(textarea)
}

import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { API_METHODS, ApiMethod, HostRule, normalizeMethod } from '@/lib/local-mock/store'
import { cn } from '@/lib/utils'

type RulesEditorProps = {
  hosts: HostRule[]
  openDataIds: string[]
  openHostIds: string[]
  openPathIds: string[]
  onAddMockData: (hostId: string, pathId: string) => void
  onAddPath: (hostId: string) => void
  onDataContentTypeChange: (hostId: string, pathId: string, dataId: string, value: string) => void
  onDataDelayChange: (hostId: string, pathId: string, dataId: string, value: number) => void
  onDataNameChange: (hostId: string, pathId: string, dataId: string, value: string) => void
  onDataResponseChange: (hostId: string, pathId: string, dataId: string, value: string) => void
  onDataStatusCodeChange: (hostId: string, pathId: string, dataId: string, value: number) => void
  onHostNameChange: (hostId: string, value: string) => void
  onPathNameChange: (hostId: string, pathId: string, value: string) => void
  onPathMethodChange: (hostId: string, pathId: string, value: ApiMethod) => void
  onRemoveData: (hostId: string, pathId: string, dataId: string) => void
  onRemoveHost: (hostId: string) => void
  onRemovePath: (hostId: string, pathId: string) => void
  onToggleData: (dataId: string, isOpen: boolean) => void
  onToggleDataEnabled: (hostId: string, pathId: string, dataId: string, checked: boolean) => void
  onToggleHost: (hostId: string, isOpen: boolean) => void
  onToggleHostEnabled: (hostId: string, checked: boolean) => void
  onTogglePath: (pathId: string, isOpen: boolean) => void
  onTogglePathEnabled: (hostId: string, pathId: string, checked: boolean) => void
  onUseTestPath: (hostId: string, pathId: string) => void
  onUseTestMockData: (hostId: string, pathId: string, dataId: string) => void
}

function getOwnDetailsState(event: React.SyntheticEvent<HTMLDetailsElement>) {
  const detailsElement = event.target
  const currentElement = event.currentTarget

  if (!(detailsElement instanceof HTMLDetailsElement)) return null
  if (!(currentElement instanceof HTMLDetailsElement)) return null
  if (detailsElement !== currentElement) return null

  return detailsElement.open
}

export function RulesEditor({
  hosts,
  openDataIds,
  openHostIds,
  openPathIds,
  onAddMockData,
  onAddPath,
  onDataContentTypeChange,
  onDataDelayChange,
  onDataNameChange,
  onDataResponseChange,
  onDataStatusCodeChange,
  onHostNameChange,
  onPathNameChange,
  onPathMethodChange,
  onRemoveData,
  onRemoveHost,
  onRemovePath,
  onToggleData,
  onToggleDataEnabled,
  onToggleHost,
  onToggleHostEnabled,
  onTogglePath,
  onTogglePathEnabled,
  onUseTestPath,
  onUseTestMockData,
}: RulesEditorProps) {
  const [renaming, setRenaming] = useState<{ id: string; method?: ApiMethod; value: string } | null>(null)
  const [copiedKey, setCopiedKey] = useState<string | null>(null)

  useEffect(() => {
    if (!copiedKey) return

    const timeoutId = window.setTimeout(() => {
      setCopiedKey(null)
    }, 1100)

    return () => window.clearTimeout(timeoutId)
  }, [copiedKey])

  const handleCopy = async (key: string, text: string) => {
    await copyToClipboard(text)
    setCopiedKey(key)
  }

  return (
    <div className="space-y-3">
      {hosts.length === 0 && (
        <p className="rounded-md border border-dashed p-4 text-sm text-zinc-600">
          No hosts yet. Start by adding a host, then add the API paths you want to mock.
        </p>
      )}

      {hosts.map((host, hostIndex) => (
        <details
          key={host.id}
          open={openHostIds.includes(host.id)}
          onToggle={(event) => {
            if (host.paths.length === 0) {
              onToggleHost(host.id, false)
              return
            }
            const isOpen = getOwnDetailsState(event)
            if (isOpen === null) return
            onToggleHost(host.id, isOpen)
          }}
          className={cn(
            'rounded-xl border border-amber-300/70 bg-gradient-to-br from-rose-100/60 via-orange-100/70 to-amber-50 p-3 shadow-sm',
            hostIndex % 2 === 0 &&
              'border-amber-400/80 from-rose-200/70 via-orange-200/75 to-amber-100',
          )}
        >
          <summary
            className={cn(
              'list-none',
              host.paths.length === 0 ? 'cursor-not-allowed opacity-80' : 'cursor-pointer',
            )}
            onClick={(event) => {
              if (host.paths.length === 0) {
                event.preventDefault()
                event.stopPropagation()
              }
            }}
          >
            <div className="flex flex-wrap items-center gap-2">
              {renaming !== null && renaming.id === host.id ? (
                <span className="flex items-center" onClick={(e) => e.stopPropagation()}>
                  <Input
                    autoFocus
                    className="h-6 w-64 rounded-r-none border-r-0 bg-white/90 py-0 text-sm"
                    value={renaming.value}
                    onChange={(e) => setRenaming({ id: renaming.id, value: e.target.value })}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        onHostNameChange(host.id, renaming.value)
                        setRenaming(null)
                      }
                      if (e.key === 'Escape') setRenaming(null)
                    }}
                  />
                  <Button
                    size="sm"
                    className="h-6 rounded-none px-2 text-xs"
                    aria-label="Save"
                    onClick={() => {
                      onHostNameChange(host.id, renaming.value)
                      setRenaming(null)
                    }}
                  >
                    <Check className="size-3.5" />
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-6 rounded-l-none border-red-300 px-2 text-xs text-red-700 hover:bg-red-100"
                    aria-label="Cancel"
                    onClick={() => setRenaming(null)}
                  >
                    <X className="size-3.5" />
                  </Button>
                </span>
              ) : (
                <span className="flex items-center gap-1 text-base font-bold text-amber-950">
                  {host.host}
                  <button
                    type="button"
                    className={cn(
                      'ml-1 rounded p-1 transition-all duration-200 hover:bg-amber-200/70 active:scale-90',
                      copiedKey === `host:${host.id}` && 'scale-110 bg-emerald-200/80',
                    )}
                    title="Copy host name"
                    onClick={async (e) => {
                      e.stopPropagation()
                      await handleCopy(`host:${host.id}`, host.host)
                    }}
                  >
                    {copiedKey === `host:${host.id}` ? (
                      <Check className="size-4 text-emerald-700" />
                    ) : (
                      <ClipboardCopy className="size-4 text-amber-700 transition-transform duration-200" />
                    )}
                  </button>
                </span>
              )}
              <span className="text-xs text-amber-900/70">{host.paths.length} path</span>
              <div className="ml-auto flex items-center gap-2">
                <span onClick={(event) => event.stopPropagation()}>
                  <Switch
                    checked={host.enabled}
                    onCheckedChange={(checked) => onToggleHostEnabled(host.id, checked)}
                  />
                </span>
                <span onClick={(event) => event.stopPropagation()}>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="outline"
                        size="icon"
                        className="size-7 rounded-full border-amber-300 bg-white/80 text-amber-900 hover:bg-amber-100"
                        aria-label="Host actions"
                      >
                        <MoreHorizontal className="size-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => setRenaming({ id: host.id, value: host.host })}>
                        Edit
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => onAddPath(host.id)}>Add API</DropdownMenuItem>
                      <DropdownMenuItem variant="destructive" onClick={() => onRemoveHost(host.id)}>
                        Remove Host
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </span>
              </div>
            </div>
          </summary>

          <div className="mt-3 space-y-2 rounded-lg border-t border-amber-200 bg-amber-50/75 p-2">
            <div className="space-y-1 pl-1 md:pl-3">
              {host.paths.map((pathRule, pathIndex) => {
                const hasEnabledMockData = pathRule.mockData.some((data) => data.enabled)

                return (
                <details
                  key={pathRule.id}
                  open={openPathIds.includes(pathRule.id)}
                  onToggle={(event) => {
                    if (pathRule.mockData.length === 0) {
                      onTogglePath(pathRule.id, false)
                      return
                    }
                    const isOpen = getOwnDetailsState(event)
                    if (isOpen === null) return
                    onTogglePath(pathRule.id, isOpen)
                  }}
                  className={cn(
                    'rounded-lg border border-amber-300/70 bg-gradient-to-br from-yellow-100/60 via-orange-100/70 to-amber-50 p-2 shadow-sm',
                    pathIndex % 2 === 0 &&
                      'border-amber-400/80 from-yellow-200/70 via-orange-200/75 to-amber-100',
                  )}
                >
                  <summary
                    className={cn(
                      'list-none',
                      pathRule.mockData.length === 0
                        ? 'cursor-not-allowed opacity-80'
                        : 'cursor-pointer',
                    )}
                    onClick={(event) => {
                      if (pathRule.mockData.length === 0) {
                        event.preventDefault()
                        event.stopPropagation()
                      }
                    }}
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      {renaming !== null && renaming.id === pathRule.id ? (
                        <span
                          className="flex items-center"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <Input
                            autoFocus
                            className="h-6 w-56 rounded-r-none border-r-0 bg-white/90 py-0 text-sm"
                            value={renaming.value}
                            onChange={(e) => setRenaming({ ...renaming, value: e.target.value })}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                onPathNameChange(host.id, pathRule.id, renaming.value)
                                onPathMethodChange(host.id, pathRule.id, renaming.method ?? pathRule.method)
                                setRenaming(null)
                              }
                              if (e.key === 'Escape') setRenaming(null)
                            }}
                          />
                          <Select
                            value={renaming.method ?? pathRule.method}
                            onValueChange={(value) =>
                              setRenaming({ ...renaming, method: normalizeMethod(value) })
                            }
                          >
                            <SelectTrigger className="h-6 w-[92px] rounded-none border-r-0 bg-white/90 px-2 text-xs font-bold text-amber-900">
                              <SelectValue placeholder="Method" />
                            </SelectTrigger>
                            <SelectContent>
                              {API_METHODS.map((method) => (
                                <SelectItem key={method} value={method}>
                                  {method}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <Button
                            size="sm"
                            className="h-6 rounded-none px-2 text-xs"
                            aria-label="Save"
                            onClick={() => {
                              onPathNameChange(host.id, pathRule.id, renaming.value)
                              onPathMethodChange(host.id, pathRule.id, renaming.method ?? pathRule.method)
                              setRenaming(null)
                            }}
                          >
                            <Check className="size-3.5" />
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-6 rounded-l-none border-red-300 px-2 text-xs text-red-700 hover:bg-red-100"
                            aria-label="Cancel"
                            onClick={() => setRenaming(null)}
                          >
                            <X className="size-3.5" />
                          </Button>
                        </span>
                      ) : (
                        <span className="flex items-center gap-2 text-sm font-semibold text-amber-900">
                          <span className="inline-flex rounded-full bg-amber-600 px-2 py-0.5 text-[10px] font-black uppercase tracking-[0.18em] text-white shadow-sm">
                            {pathRule.method}
                          </span>
                          <span>{pathRule.path}</span>
                          <button
                            type="button"
                            className={cn(
                              'ml-1 rounded p-1 transition-all duration-200 hover:bg-amber-200/70 active:scale-90',
                              copiedKey === `path:${pathRule.id}` && 'scale-110 bg-emerald-200/80',
                            )}
                            title="Copy API path"
                            onClick={async (e) => {
                              e.stopPropagation()
                              await handleCopy(
                                `path:${pathRule.id}`,
                                `${pathRule.method} ${pathRule.path}`,
                              )
                            }}
                          >
                            {copiedKey === `path:${pathRule.id}` ? (
                              <Check className="size-4 text-emerald-700" />
                            ) : (
                              <ClipboardCopy className="size-4 text-amber-700 transition-transform duration-200" />
                            )}
                          </button>
                        </span>
                      )}
                      <span className="text-xs text-amber-900/70">
                        {pathRule.mockData.length} data mocks
                      </span>
                      <div className="ml-auto flex items-center gap-2">
                        <span onClick={(event) => event.stopPropagation()}>
                          <Switch
                            checked={pathRule.enabled}
                            onCheckedChange={(checked) =>
                              onTogglePathEnabled(host.id, pathRule.id, checked)
                            }
                          />
                        </span>
                        <span onClick={(event) => event.stopPropagation()}>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                variant="outline"
                                size="icon"
                                className="size-7 rounded-full border-amber-300 bg-white/80 text-amber-900 hover:bg-amber-100"
                                aria-label="API actions"
                              >
                                <MoreHorizontal className="size-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem
                                onClick={() =>
                                  setRenaming({
                                    id: pathRule.id,
                                    method: pathRule.method,
                                    value: pathRule.path,
                                  })
                                }
                              >
                                Edit
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => onAddMockData(host.id, pathRule.id)}>
                                Add Data Mock
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                variant="destructive"
                                onClick={() => onRemovePath(host.id, pathRule.id)}
                              >
                                Remove API
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </span>
                      </div>
                    </div>
                  </summary>

                  <div className="mt-2 space-y-2 rounded-md border-t border-amber-200 bg-amber-50/80 p-2">
                    <div className="overflow-hidden rounded-md border border-teal-300/70">
                      {pathRule.mockData.map((dataRule, dataIndex) => (
                        <details
                          key={dataRule.id}
                          open={openDataIds.includes(dataRule.id)}
                          onToggle={(event) => {
                            const isOpen = getOwnDetailsState(event)
                            if (isOpen === null) return
                            onToggleData(dataRule.id, isOpen)
                          }}
                          className={cn(
                            'border-b border-teal-200 bg-gradient-to-br from-cyan-100/70 via-sky-100/70 via-teal-100/70 to-emerald-50 p-2 last:border-b-0',
                            dataIndex % 2 === 0 &&
                              'border-teal-400/80 from-cyan-200/75 via-sky-200/75 via-teal-200/75 to-emerald-100',
                          )}
                        >
                          <summary className="cursor-pointer list-none">
                            <div className="flex flex-wrap items-center gap-2">
                              {renaming !== null && renaming.id === dataRule.id ? (
                                <span
                                  className="flex items-center"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <Input
                                    autoFocus
                                    className="h-6 w-56 rounded-r-none border-r-0 bg-white/90 py-0 text-sm"
                                    value={renaming.value}
                                    onChange={(e) => setRenaming({ id: renaming.id, value: e.target.value })}
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter') { onDataNameChange(host.id, pathRule.id, dataRule.id, renaming.value); setRenaming(null) }
                                      if (e.key === 'Escape') setRenaming(null)
                                    }}
                                  />
                                  <Button
                                    size="sm"
                                    className="h-6 rounded-none px-2 text-xs"
                                    aria-label="Save"
                                    onClick={() => { onDataNameChange(host.id, pathRule.id, dataRule.id, renaming.value); setRenaming(null) }}
                                  >
                                    <Check className="size-3.5" />
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="h-6 rounded-l-none border-red-300 px-2 text-xs text-red-700 hover:bg-red-100"
                                    aria-label="Cancel"
                                    onClick={() => setRenaming(null)}
                                  >
                                    <X className="size-3.5" />
                                  </Button>
                                </span>
                              ) : (
                                <span className="text-sm font-semibold text-teal-900">
                                  {dataRule.name || `Mock Data ${dataIndex + 1}`}
                                </span>
                              )}
                              <div className="ml-auto flex items-center gap-2">
                                <span onClick={(event) => event.stopPropagation()}>
                                  <Button
                                    variant="outline"
                                    size="icon-sm"
                                    className="rounded-full border-teal-300 bg-white/80 text-teal-900 hover:bg-teal-100 disabled:border-zinc-200 disabled:bg-zinc-100 disabled:text-zinc-400"
                                    aria-label="Test mock data"
                                    disabled={!dataRule.enabled}
                                    onClick={() => onUseTestMockData(host.id, pathRule.id, dataRule.id)}
                                  >
                                    <FlaskConical className="size-4" />
                                  </Button>
                                </span>
                                <span onClick={(event) => event.stopPropagation()}>
                                  <Switch
                                    checked={dataRule.enabled}
                                    onCheckedChange={(checked) =>
                                      onToggleDataEnabled(host.id, pathRule.id, dataRule.id, checked)
                                    }
                                  />
                                </span>
                                <span onClick={(event) => event.stopPropagation()}>
                                  <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                      <Button
                                        variant="outline"
                                        size="icon"
                                        className="size-7 rounded-full border-teal-300 bg-white/80 text-teal-900 hover:bg-teal-100"
                                        aria-label="Data actions"
                                      >
                                        <MoreHorizontal className="size-4" />
                                      </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end">
                                      <DropdownMenuItem
                                        onClick={() => setRenaming({ id: dataRule.id, value: dataRule.name })}
                                      >
                                        Edit
                                      </DropdownMenuItem>
                                      <DropdownMenuItem
                                        disabled={!dataRule.enabled}
                                        onClick={() => onUseTestMockData(host.id, pathRule.id, dataRule.id)}
                                      >
                                        Test Request
                                      </DropdownMenuItem>
                                      <DropdownMenuItem
                                        variant="destructive"
                                        onClick={() => onRemoveData(host.id, pathRule.id, dataRule.id)}
                                      >
                                        Remove Data
                                      </DropdownMenuItem>
                                    </DropdownMenuContent>
                                  </DropdownMenu>
                                </span>
                              </div>
                            </div>
                          </summary>

                          <div className="mt-2 space-y-2 rounded-md border-t border-teal-200 bg-teal-50/75 p-2">
                            <div className="grid grid-cols-1 gap-1.5 md:grid-cols-3">
                              <div className="relative">
                                <span className="pointer-events-none absolute inset-y-0 left-0 z-10 inline-flex items-center rounded-l-md border-r border-sky-300 bg-sky-100 px-2 text-[10px] font-semibold text-sky-800">
                                  Status Code
                                </span>
                                <Input
                                  type="number"
                                  value={dataRule.statusCode}
                                  onChange={(event) =>
                                    onDataStatusCodeChange(
                                      host.id,
                                      pathRule.id,
                                      dataRule.id,
                                      Number(event.target.value || 200),
                                    )
                                  }
                                  placeholder="200"
                                  className="rounded-l-none pl-28"
                                />
                              </div>
                              <div className="relative">
                                <span className="pointer-events-none absolute inset-y-0 left-0 z-10 inline-flex items-center rounded-l-md border-r border-teal-300 bg-teal-100 px-2 text-[10px] font-semibold text-teal-800">
                                  Content Type
                                </span>
                                <Input
                                  value={dataRule.contentType}
                                  onChange={(event) =>
                                    onDataContentTypeChange(
                                      host.id,
                                      pathRule.id,
                                      dataRule.id,
                                      event.target.value,
                                    )
                                  }
                                  placeholder="application/json"
                                  className="rounded-l-none pl-[7.75rem]"
                                />
                              </div>
                              <div className="relative">
                                <span className="pointer-events-none absolute inset-y-0 left-0 z-10 inline-flex items-center rounded-l-md border-r border-violet-300 bg-violet-100 px-2 text-[10px] font-semibold text-violet-800">
                                  Delay (ms)
                                </span>
                                <Input
                                  type="number"
                                  value={dataRule.delayMs}
                                  onChange={(event) =>
                                    onDataDelayChange(
                                      host.id,
                                      pathRule.id,
                                      dataRule.id,
                                      Number(event.target.value || 0),
                                    )
                                  }
                                  placeholder="0"
                                  className="rounded-l-none pl-24"
                                />
                              </div>
                            </div>

                            <div className="space-y-1">
                              <label className="text-xs font-medium text-teal-900">Response Body</label>
                              <Textarea
                                rows={6}
                                value={dataRule.responseBody}
                                onChange={(event) =>
                                  onDataResponseChange(host.id, pathRule.id, dataRule.id, event.target.value)
                                }
                              />
                            </div>
                          </div>
                        </details>
                      ))}
                    </div>
                  </div>
                </details>
                )
              })}
            </div>
          </div>
        </details>
      ))}
    </div>
  )
}
