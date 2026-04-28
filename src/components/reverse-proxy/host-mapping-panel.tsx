'use client'

import { useEffect, useState } from 'react'
import { Check, Pencil, Trash2, X } from 'lucide-react'
import {
  AlertDialog,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogAction,
  AlertDialogCancel,
} from '@/components/ui/alert-dialog'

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

import { SidePanel } from '@/components/local-mock/side-panel'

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
  // สำหรับ side panel เพิ่มใหม่
  const [isAddPanelOpen, setIsAddPanelOpen] = useState(false)
  const [newHost, setNewHost] = useState('')
  const [newPort, setNewPort] = useState('')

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

      <div className="mt-4 mb-3 flex justify-end">
        <Button type="button" className="bg-cyan-600 text-white hover:bg-cyan-700" onClick={() => setIsAddPanelOpen(true)}>
          + Add Host Mapping
        </Button>
      </div>

      <div className="space-y-3">
        {draftMappings.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-cyan-200 bg-white/70 px-4 py-6 text-sm text-zinc-500">
            No nginx host mappings found.
          </div>
        ) : (
          <>
            <div className="flex items-center gap-3 px-1">
              <div className="flex-1 grid grid-cols-[minmax(0,1.35fr)_100px] gap-3">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-800/70">Host</p>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-800/70">Map Port</p>
              </div>
              <div style={{ width: 88 }} className="flex justify-end">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-800/70">Action</p>
              </div>
            </div>

            {draftMappings.map((mapping) => {
              const isEditing = editingId === mapping.id

              return (
                <div
                  key={mapping.id}
                  className="relative flex items-center gap-3 rounded-2xl border border-cyan-200/80 bg-white/78 p-4"
                >
                  <div className="flex-1 grid grid-cols-[minmax(0,1.35fr)_100px] gap-3">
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
                  </div>
                  <div style={{ width: 88 }} className="flex justify-end items-center gap-2 ml-2">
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
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button type="button" variant="outline" size="icon" className="border-red-200 bg-white text-red-700 hover:bg-red-50">
                              <Trash2 className="size-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle className="text-red-600">Confirm Delete Mapping</AlertDialogTitle>
                              <AlertDialogDescription>
                                Are you sure you want to delete host mapping <b>{mapping.serverName}</b> (port {mapping.port})?
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction className="bg-red-600 hover:bg-red-700 text-white" onClick={() => void removeMapping(mapping.id)}>
                                Delete
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </>
                    )}
                  </div>
                </div>
              )
            })}
          </>
        )}
      </div>

      {/* SidePanel สำหรับเพิ่ม host mapping */}
      <SidePanel
        title="Add Host Mapping"
        description="เพิ่ม host และ port สำหรับ reverse proxy gateway"
        isOpen={isAddPanelOpen}
        onClose={() => setIsAddPanelOpen(false)}
        colorScheme="cyan"
      >
        <div className="mb-4">
          <label className="block text-xs font-semibold text-cyan-900 mb-1">Host</label>
          <Input
            value={newHost}
            onChange={e => setNewHost(e.target.value)}
            placeholder="เช่น customer-profile-internal-inquiry"
            className="border-cyan-300 bg-white shadow-sm focus-visible:ring-cyan-400"
          />
        </div>
        <div className="mb-4">
          <label className="block text-xs font-semibold text-cyan-900 mb-1">Port</label>
          <Input
            value={newPort}
            onChange={e => setNewPort(e.target.value.replace(/\D/g, ''))}
            placeholder="เช่น 9001"
            className="border-cyan-300 bg-white shadow-sm focus-visible:ring-cyan-400"
          />
        </div>
        <Button
          className="w-full bg-cyan-600 text-white hover:bg-cyan-700"
          onClick={async () => {
            if (!newHost.trim() || !newPort.trim()) return
            // เพิ่ม mapping ใหม่
            const nextMappings = [
              ...draftMappings,
              {
                id: `${newHost.trim()}-${draftMappings.length}`,
                serverName: newHost.trim(),
                port: newPort.trim(),
              },
            ]
            await onSave(nextMappings.map(m => ({ port: m.port, serverName: m.serverName })))
            setIsAddPanelOpen(false)
            setNewHost('')
            setNewPort('')
          }}
        >
          Add Host Mapping
        </Button>
      </SidePanel>
    </section>
  )
}
