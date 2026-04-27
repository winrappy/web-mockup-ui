'use client'

import type { TrafficLogEntry } from '@/lib/local-mock/server-store'
import { Button } from '@/components/ui/button'

const outcomeStyles: Record<TrafficLogEntry['outcome'], string> = {
  mock: 'bg-emerald-100 text-emerald-800',
  nginx: 'bg-cyan-100 text-cyan-800',
  'no-match': 'bg-rose-100 text-rose-800',
}

const outcomeLabels: Record<TrafficLogEntry['outcome'], string> = {
  mock: 'Mock',
  nginx: 'Nginx',
  'no-match': 'No Match',
}

const sourceStyles: Record<TrafficLogEntry['source'], string> = {
  browser: 'bg-zinc-100 text-zinc-700',
  nginx: 'bg-cyan-100 text-cyan-800',
  server: 'bg-violet-100 text-violet-800',
}

export function TrafficLogPanel({
  logs,
  onClear,
}: {
  logs: TrafficLogEntry[]
  onClear: () => void
}) {
  return (
    <section className="rounded-2xl border border-violet-300/60 bg-violet-50/60 p-4 shadow-[0_18px_40px_-28px_rgba(124,58,237,0.35)]">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-col gap-1">
          <span className="text-xs font-semibold uppercase tracking-widest text-violet-700">
            Traffic Logs
          </span>
          <span className="text-sm text-violet-900">All requests that reached the web gateway</span>
          <span className="text-xs text-violet-700/80">Mock and no-match come from web. Nginx entries come from nginx access logs.</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs font-medium text-violet-700">Total logs: {logs.length}</span>
          <Button
            variant="outline"
            size="sm"
            className="border-violet-300 bg-white/85 text-violet-900 hover:bg-violet-50"
            onClick={onClear}
            disabled={logs.length === 0}
          >
            Clear Logs
          </Button>
        </div>
      </div>

      <div className="mt-4 space-y-3">
        {logs.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-violet-200 bg-white/70 px-4 py-6 text-sm text-zinc-500">
            No traffic yet.
          </div>
        ) : (
          logs.map((log) => (
            <div key={log.id} className="rounded-2xl border border-violet-200/80 bg-white/85 p-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded bg-violet-100 px-2 py-1 text-xs font-semibold text-violet-900">
                  {log.method}
                </span>
                <span className={`rounded px-2 py-1 text-xs font-semibold ${outcomeStyles[log.outcome]}`}>
                  {outcomeLabels[log.outcome]}
                </span>
                <span className={`rounded px-2 py-1 text-xs font-semibold ${sourceStyles[log.source]}`}>
                  {log.source}
                </span>
                <span className="rounded bg-white px-2 py-1 text-xs font-semibold text-zinc-800 shadow-sm">
                  {log.statusCode}
                </span>
                <span className="ml-auto text-xs text-zinc-500">{log.timestamp}</span>
              </div>
              <div className="mt-3 space-y-1">
                <p className="break-all font-mono text-sm font-semibold text-zinc-900">{log.url}</p>
                <p className="break-all text-xs text-zinc-600">{log.rule}</p>
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  )
}
