import { ReactNode } from 'react'
import { X } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { cn } from '@/lib/utils'

type ColorScheme = 'default' | 'amber' | 'cyan' | 'violet' | 'sky' | 'emerald'

const colorSchemeClasses: Record<
  ColorScheme,
  {
    card: string
    close: string
    description: string
    glow: string
    header: string
    title: string
  }
> = {
  default: {
    card: 'border-zinc-900/10 bg-white/86',
    close: 'text-zinc-700 hover:bg-white/70',
    description: 'text-zinc-700/80',
    glow: 'from-white/85 via-white/55 to-transparent',
    header: 'border-zinc-900/10 bg-white/48',
    title: 'text-zinc-950',
  },
  amber: {
    card: 'border-amber-300/60 bg-amber-50/84',
    close: 'text-amber-900 hover:bg-white/72',
    description: 'text-amber-900/75',
    glow: 'from-amber-200/70 via-orange-100/40 to-transparent',
    header: 'border-amber-300/40 bg-amber-100/52',
    title: 'text-amber-950',
  },
  cyan: {
    card: 'border-cyan-300/60 bg-cyan-50/84',
    close: 'text-cyan-900 hover:bg-white/72',
    description: 'text-cyan-900/75',
    glow: 'from-cyan-200/70 via-sky-100/40 to-transparent',
    header: 'border-cyan-300/40 bg-cyan-100/52',
    title: 'text-cyan-950',
  },
  violet: {
    card: 'border-violet-300/60 bg-violet-50/84',
    close: 'text-violet-900 hover:bg-white/72',
    description: 'text-violet-900/75',
    glow: 'from-violet-200/70 via-fuchsia-100/40 to-transparent',
    header: 'border-violet-300/40 bg-violet-100/52',
    title: 'text-violet-950',
  },
  sky: {
    card: 'border-sky-300/60 bg-sky-50/84',
    close: 'text-sky-800 hover:bg-white/70',
    description: 'text-sky-800/80',
    glow: 'from-sky-200/70 via-white/40 to-transparent',
    header: 'border-sky-300/40 bg-sky-100/52',
    title: 'text-sky-950',
  },
  emerald: {
    card: 'border-emerald-300/60 bg-emerald-50/84',
    close: 'text-emerald-800 hover:bg-white/70',
    description: 'text-emerald-800/80',
    glow: 'from-emerald-200/70 via-white/40 to-transparent',
    header: 'border-emerald-300/40 bg-emerald-100/52',
    title: 'text-emerald-950',
  },
}

type SidePanelProps = {
  children: ReactNode
  className?: string
  colorScheme?: ColorScheme
  description: string
  isOpen: boolean
  onClose: () => void
  title: string
}

export function SidePanel({
  children,
  className,
  colorScheme = 'default',
  description,
  isOpen,
  onClose,
  title,
}: SidePanelProps) {
  const colors = colorSchemeClasses[colorScheme]

  return (
    <>
      <button
        type="button"
        className={cn(
          'fixed inset-0 z-30 bg-zinc-950/18 backdrop-blur-[2px] transition-opacity duration-300',
          isOpen ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0',
        )}
        aria-label="Close panel"
        onClick={onClose}
      />
      <div
        className={cn(
          'fixed inset-y-0 right-0 z-40 w-[min(92vw,440px)] transition-transform duration-300',
          isOpen ? 'translate-x-0' : 'translate-x-full',
          className,
        )}
      >
        <Card
          className={cn(
            'relative flex h-full flex-col overflow-hidden rounded-l-[2rem] rounded-r-none shadow-[0_30px_80px_-24px_rgba(15,23,42,0.45)] backdrop-blur-xl',
            colors.card,
          )}
        >
          <div className={cn('absolute inset-x-0 top-0 h-40 bg-gradient-to-b', colors.glow)} />
          <CardHeader className={cn('relative gap-5 border-b pb-4', colors.header)}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <CardTitle className={cn('text-2xl font-black tracking-tight', colors.title)}>
                  {title}
                </CardTitle>
                <CardDescription className={cn('mt-1 max-w-sm text-sm', colors.description)}>
                  {description}
                </CardDescription>
              </div>
              <Button
                variant="ghost"
                size="icon"
                className={cn('rounded-full', colors.close)}
                onClick={onClose}
              >
                <X className="size-4" />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="relative flex-1 space-y-4 overflow-y-auto p-6">
            {children}
          </CardContent>
        </Card>
      </div>
    </>
  )
}
