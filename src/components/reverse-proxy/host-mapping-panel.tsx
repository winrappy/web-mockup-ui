'use client'

import { useEffect, useState } from 'react'
import { Check, Pencil, Trash2, X } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

export type NginxHostMapping = {
  serverName: string
  proxyPass: string
}

type EditableMapping = {
  id: string
  port: string
  serverName: string
}

function extractPort(proxyPass: string) {
  const match = proxyPass.match(/:(\d+)(?:\/)?$/)
  return match?.[1] ?? ''
}

export function HostMappingPanel({
  mappings,
  onSave,
}: {
  mappings: NginxHostMapping[]
  onSave: (mappings: Array<{ port: string; serverName: string }>) => Promise<void>
}) {
  const [draftMappings, setDraftMappings] = useState<EditableMapping[]>([])
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editingDraft, setEditingDraft] = useState<{ port: string; serverName: string }>({
    port: '',
    serverName: '',
  })

  useEffect(() => {
    setDraftMappings(
      mappings.map((mapping, index) => ({
        id: `${mapping.serverName}-${index}`,
        port: extractPort(mapping.proxyPass),
        serverName: mapping.serverName,
      })),
    )
    setEditingId(null)
  }, [mappings])

  const startEdit = (mapping: EditableMapping) => {
    setEditingId(mapping.id)
    setEditingDraft({
      port: mapping.port,
      serverName: mapping.serverName,
    })
  }

  const cancelEdit = () => {
    setEditingId(null)
    setEditingDraft({ port: '', serverName: '' })
  }

  const saveRow = async (id: string) => {
    const nextMappings = draftMappings.map((mapping) =>
      mapping.id === id ? { ...mapping, ...editingDraft } : mapping,
    )
    await onSave(
      nextMappings.map((mapping) => ({
        port: mapping.port,
        serverName: mapping.serverName,
      })),
    )
  }

  const removeMapping = async (id: string) => {
    const nextMappings = draftMappings.filter((mapping) => mapping.id !== id)
    await onSave(
      nextMappings.map((mapping) => ({
        port: mapping.port,
        serverName: mapping.serverName,
      })),
    )
  }

  return (
    <section className="rounded-2xl border border-cyan-300/60 bg-cyan-50/60 p-4 shadow-[0_18px_40px_-28px_rgba(8,145,178,0.45)]">
      <div className="flex flex-col gap-1">
        <span className="text-xs font-semibold uppercase tracking-widest text-cyan-700">
          Reverse Proxy Gateway
        </span>
        <span className="text-sm text-cyan-900">Edit host-to-port mappings stored in `gateways/nginx.conf`</span>
      </div>

      <div className="mt-4 space-y-3">
        {draftMappings.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-cyan-200 bg-white/70 px-4 py-6 text-sm text-zinc-500">
            No nginx host mappings found.
          </div>
        ) : (
          <>
            <div className="grid gap-3 px-1 sm:grid-cols-[minmax(0,1.35fr)_110px_124px]">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-800/70">Host</p>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-800/70">Map Port</p>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-800/70">Action</p>
            </div>

            {draftMappings.map((mapping) => {
              const isEditing = editingId === mapping.id

              return (
                <div
                  key={mapping.id}
                  className="grid gap-3 rounded-2xl border border-cyan-200/80 bg-white/78 p-4 sm:grid-cols-[minmax(0,1.35fr)_110px_124px]"
                >
                  <Input
                    value={isEditing ? editingDraft.serverName : mapping.serverName}
                    onChange={(event) =>
                      setEditingDraft((current) => ({ ...current, serverName: event.target.value }))
                    }
                    placeholder="customer-profile-internal-inquiry"
                    className="border-cyan-300 bg-white shadow-sm focus-visible:ring-cyan-400 disabled:opacity-100"
                    disabled={!isEditing}
                  />
                  <Input
                    value={isEditing ? editingDraft.port : mapping.port}
                    onChange={(event) =>
                      setEditingDraft((current) => ({
                        ...current,
                        port: event.target.value.replace(/\D/g, ''),
                      }))
                    }
                    placeholder="9001"
                    className="border-cyan-300 bg-white shadow-sm focus-visible:ring-cyan-400 disabled:opacity-100"
                    disabled={!isEditing}
                  />
                  <div className="flex items-center gap-2">
                    {isEditing ? (
                      <>
                        <Button type="button" className="flex-1 bg-cyan-600 text-white hover:bg-cyan-700" onClick={() => void saveRow(mapping.id)}>
                          <Check className="size-4" />
                          Save
                        </Button>
                        <Button type="button" variant="outline" className="border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50" onClick={cancelEdit}>
                          <X className="size-4" />
                        </Button>
                      </>
                    ) : (
                      <>
                        <Button type="button" variant="outline" size="icon" className="border-cyan-300 bg-white text-cyan-900 hover:bg-cyan-50" onClick={() => startEdit(mapping)}>
                          <Pencil className="size-4" />
                        </Button>
                        <Button type="button" variant="outline" size="icon" className="border-red-200 bg-white text-red-700 hover:bg-red-50" onClick={() => void removeMapping(mapping.id)}>
                          <Trash2 className="size-4" />
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              )
            })}
          </>
        )}
      </div>
    </section>
  )
}
