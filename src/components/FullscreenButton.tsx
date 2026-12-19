import { useEffect, useState } from 'react'
import { Btn } from './ui'

// Safari (iPad) kennt die Fullscreen-API teils nur mit webkit-Präfix.
type WebkitDocument = Document & {
  webkitFullscreenElement?: Element | null
  webkitFullscreenEnabled?: boolean
  webkitExitFullscreen?: () => Promise<void> | void
}
type WebkitElement = HTMLElement & { webkitRequestFullscreen?: () => Promise<void> | void }

const doc = document as WebkitDocument

const fullscreenElement = () => doc.fullscreenElement ?? doc.webkitFullscreenElement ?? null

/** Als Home-Bildschirm-App gestartet? Dann ist die App schon randlos. */
const isStandalone = () =>
  window.matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true

export const fullscreenSupported = () =>
  !isStandalone() && !!(doc.fullscreenEnabled || doc.webkitFullscreenEnabled)

async function toggleFullscreen() {
  try {
    if (fullscreenElement()) {
      await (doc.exitFullscreen ? doc.exitFullscreen() : doc.webkitExitFullscreen?.())
    } else {
      const el = document.documentElement as WebkitElement
      await (el.requestFullscreen ? el.requestFullscreen({ navigationUI: 'hide' }) : el.webkitRequestFullscreen?.())
    }
  } catch {
    // Vom Browser abgelehnt – dann bleibt es einfach beim normalen Modus.
  }
}

export function useIsFullscreen() {
  const [active, setActive] = useState(() => !!fullscreenElement())
  useEffect(() => {
    const update = () => setActive(!!fullscreenElement())
    document.addEventListener('fullscreenchange', update)
    document.addEventListener('webkitfullscreenchange', update)
    return () => {
      document.removeEventListener('fullscreenchange', update)
      document.removeEventListener('webkitfullscreenchange', update)
    }
  }, [])
  return active
}

export function FullscreenButton({ className }: { className?: string }) {
  const active = useIsFullscreen()
  if (!fullscreenSupported()) return null
  return (
    <Btn
      variant="ghost"
      className={className}
      onClick={toggleFullscreen}
      aria-label={active ? 'Vollbild beenden' : 'Vollbild'}
      title={active ? 'Vollbild beenden' : 'Vollbild'}
    >
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
        {active ? (
          <path d="M9 3v6H3M15 3v6h6M9 21v-6H3M15 21v-6h6" />
        ) : (
          <path d="M3 9V3h6M21 9V3h-6M3 15v6h6M21 15v6h-6" />
        )}
      </svg>
      <span className="hidden sm:inline">{active ? 'Vollbild aus' : 'Vollbild'}</span>
    </Btn>
  )
}
