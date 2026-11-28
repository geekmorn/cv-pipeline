"use client"

import { type Draft, produce } from "immer"
import { useEffect, useRef, useState } from "react"
import { toast } from "sonner"

import type { CvDesign, CvDocument } from "@/domain/cv"
import { saveCv } from "@/server/cv/actions"

export type EditorDoc = { data: CvDocument; design: CvDesign }
export type SaveStatus = "saved" | "dirty" | "saving" | "error"

const SAVE_DELAY = 700
/** Edits closer together than this collapse into one undo step */
const UNDO_COALESCE = 800
const UNDO_LIMIT = 200

/**
 * Editor state with debounced autosave and undo/redo. Updates are immer
 * recipes; the refs hold the source of truth so event handlers never read
 * stale state, and saving happens from handlers rather than effects.
 */
export function useCvEditor(id: string, initial: EditorDoc) {
  const [doc, setDoc] = useState(initial)
  const [status, setStatus] = useState<SaveStatus>("saved")
  const [history, setHistory] = useState({ canUndo: false, canRedo: false })

  const latest = useRef(initial)
  const past = useRef<EditorDoc[]>([])
  const future = useRef<EditorDoc[]>([])
  const lastPushAt = useRef(0)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const saveSeq = useRef(0)
  const dirty = useRef(false)

  /** Saves now if anything changed since the last save */
  async function flush() {
    clearTimeout(timer.current)
    if (!dirty.current) return
    dirty.current = false
    const seq = ++saveSeq.current
    const snapshot = latest.current
    setStatus("saving")
    try {
      const result = await saveCv({
        id,
        data: snapshot.data,
        design: snapshot.design,
      })
      if (!result.ok) dirty.current = true
      if (seq !== saveSeq.current) return
      if (result.ok) {
        setStatus("saved")
      } else {
        setStatus("error")
        toast.error("Couldn't save", { description: result.error })
      }
    } catch (error) {
      dirty.current = true
      if (seq !== saveSeq.current) return
      setStatus("error")
      toast.error("Couldn't save", {
        description: error instanceof Error ? error.message : String(error),
      })
    }
  }

  function apply(next: EditorDoc, recordHistory: boolean) {
    if (recordHistory) {
      const now = Date.now()
      if (now - lastPushAt.current > UNDO_COALESCE) {
        past.current = [...past.current, latest.current].slice(-UNDO_LIMIT)
      }
      lastPushAt.current = now
      future.current = []
    }
    latest.current = next
    dirty.current = true
    setDoc(next)
    setHistory({
      canUndo: past.current.length > 0,
      canRedo: future.current.length > 0,
    })
    setStatus("dirty")
    clearTimeout(timer.current)
    timer.current = setTimeout(() => void flush(), SAVE_DELAY)
  }

  function updateData(recipe: (draft: Draft<CvDocument>) => void) {
    apply(
      { ...latest.current, data: produce(latest.current.data, recipe) },
      true,
    )
  }

  function updateDesign(patch: Partial<CvDesign>) {
    apply(
      { ...latest.current, design: { ...latest.current.design, ...patch } },
      true,
    )
  }

  function replaceData(data: CvDocument) {
    apply({ ...latest.current, data }, true)
  }

  function undo() {
    const previous = past.current.at(-1)
    if (!previous) return
    past.current = past.current.slice(0, -1)
    future.current = [latest.current, ...future.current]
    lastPushAt.current = 0
    apply(previous, false)
  }

  function redo() {
    const next = future.current[0]
    if (!next) return
    future.current = future.current.slice(1)
    past.current = [...past.current, latest.current]
    lastPushAt.current = 0
    apply(next, false)
  }

  // Warn before leaving with unsaved edits
  useEffect(() => {
    if (status !== "dirty" && status !== "saving") return
    const onBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener("beforeunload", onBeforeUnload)
    return () => window.removeEventListener("beforeunload", onBeforeUnload)
  }, [status])

  return {
    doc,
    status,
    ...history,
    updateData,
    updateDesign,
    replaceData,
    undo,
    redo,
    flush,
  }
}

export type CvEditor = ReturnType<typeof useCvEditor>
