"use client"

import {
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  useRef,
  useSyncExternalStore,
} from "react"

import { cn } from "@/lib/cn"

/**
 * Limits of each pane. The CSS clamp() below enforces them on any window
 * size; the stored ratio is only the preferred width of the left pane.
 */
const LEFT = { minPx: 360, minRatio: 0.3, maxRatio: 0.65 }
const RIGHT = { minPx: 420, maxRatio: 1 - LEFT.minRatio }
const DEFAULT_RATIO = 0.46
const KEY_STEP = 0.02
const STORAGE_KEY = "cv-studio:editor-split"

const columns = (ratio: number) =>
  `clamp(max(${LEFT.minPx}px, ${LEFT.minRatio * 100}%), ${ratio * 100}%, ` +
  `min(${LEFT.maxRatio * 100}%, 100% - ${RIGHT.minPx}px)) auto minmax(0, 1fr)`

const clampRatio = (ratio: number) =>
  Math.min(LEFT.maxRatio, Math.max(1 - RIGHT.maxRatio, ratio))

// The ratio lives in localStorage; useSyncExternalStore keeps SSR on the default
const listeners = new Set<() => void>()
function subscribe(listener: () => void) {
  listeners.add(listener)
  window.addEventListener("storage", listener)
  return () => {
    listeners.delete(listener)
    window.removeEventListener("storage", listener)
  }
}
function readRatio(): number {
  const stored = Number(localStorage.getItem(STORAGE_KEY))
  return stored > 0 ? clampRatio(stored) : DEFAULT_RATIO
}
function writeRatio(ratio: number) {
  localStorage.setItem(STORAGE_KEY, String(clampRatio(ratio)))
  for (const listener of listeners) listener()
}

/** Two panes with a draggable divider (lg screens; stacked below that) */
export function SplitPane({
  left,
  right,
}: {
  left: ReactNode
  right: ReactNode
}) {
  const ratio = useSyncExternalStore(subscribe, readRatio, () => DEFAULT_RATIO)
  const container = useRef<HTMLDivElement>(null)
  const dragging = useRef(false)

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    dragging.current = true
    document.body.style.cursor = "col-resize"
    document.body.style.userSelect = "none"
  }
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const box = container.current?.getBoundingClientRect()
    if (!dragging.current || !box) return
    writeRatio((event.clientX - box.left) / box.width)
  }
  const onPointerUp = () => {
    dragging.current = false
    document.body.style.cursor = ""
    document.body.style.userSelect = ""
  }
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = { ArrowLeft: -KEY_STEP, ArrowRight: KEY_STEP }[event.key]
    if (step) {
      event.preventDefault()
      writeRatio(ratio + step)
    } else if (event.key === "Home" || event.key === "End") {
      event.preventDefault()
      writeRatio(event.key === "Home" ? 0 : 1)
    }
  }

  return (
    <div
      ref={container}
      className="flex min-h-0 flex-1 flex-col lg:grid"
      style={{ gridTemplateColumns: columns(ratio) }}
    >
      <div className="flex min-h-0 flex-1 flex-col">{left}</div>
      <div
        role="separator"
        aria-orientation="vertical"
        aria-label="Resize panels"
        aria-valuenow={Math.round(ratio * 100)}
        aria-valuemin={Math.round((1 - RIGHT.maxRatio) * 100)}
        aria-valuemax={Math.round(LEFT.maxRatio * 100)}
        tabIndex={0}
        title="Drag to resize · double-click to reset"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onDoubleClick={() => writeRatio(DEFAULT_RATIO)}
        onKeyDown={onKeyDown}
        className={cn(
          // z-10: the hit area overlaps both panes and must sit above them
          "group relative z-10 hidden w-px cursor-col-resize bg-border outline-none lg:block",
          // Wider invisible hit area; highlighted while hovered or focused
          "before:absolute before:inset-y-0 before:-right-1.5 before:-left-1.5 before:content-['']",
          "after:absolute after:inset-y-0 after:-left-px after:w-[3px] after:bg-ring after:opacity-0 after:transition-opacity after:content-['']",
          "hover:after:opacity-60 focus-visible:after:opacity-100",
        )}
      />
      <div className="hidden min-h-0 lg:block">{right}</div>
    </div>
  )
}
