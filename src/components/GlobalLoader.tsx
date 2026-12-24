import { useSyncExternalStore } from 'react'
import { isLoading, subscribeLoading } from '../lib/loading'

export default function GlobalLoader() {
  const loading = useSyncExternalStore(subscribeLoading, isLoading, () => false)
  if (!loading) return null

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-canvas/70" role="status" aria-live="polite" aria-label="Loading">
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-line bg-surface px-6 py-5">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-primary-600 border-t-transparent" />
        <p className="text-sm text-subtle">Please wait...</p>
      </div>
    </div>
  )
}
