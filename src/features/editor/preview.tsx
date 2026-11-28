"use client"

import { MinusIcon, PlusIcon } from "lucide-react"
import { useDeferredValue, useEffect, useRef, useState } from "react"

import { CvRender } from "@/templates/templates"
import { Button } from "@/ui/button"

import type { EditorDoc } from "./use-cv-editor"

const MM_TO_PX = 96 / 25.4

/**
 * Live preview: the same CvRender the PDF uses, scaled to fit the pane.
 * Red lines mark approximately where pages break.
 */
export function Preview({ doc }: { doc: EditorDoc }) {
  const deferred = useDeferredValue(doc)
  const container = useRef<HTMLDivElement>(null)
  const paper = useRef<HTMLDivElement>(null)
  const [fit, setFit] = useState(0.8)
  const [zoom, setZoom] = useState<number | null>(null)
  const [height, setHeight] = useState(297 * MM_TO_PX)

  const widthPx = (deferred.design.paper === "Letter" ? 215.9 : 210) * MM_TO_PX
  const scale = zoom ?? fit

  // Fit to width of the pane; track the paper's height for the scaled box
  useEffect(() => {
    const pane = container.current
    const page = paper.current
    if (!pane || !page) return
    const observer = new ResizeObserver(() => {
      setFit(Math.min(1.2, (pane.clientWidth - 48) / widthPx))
      setHeight(page.offsetHeight)
    })
    observer.observe(pane)
    observer.observe(page)
    return () => observer.disconnect()
  }, [widthPx])

  return (
    <div ref={container} className="relative h-full overflow-auto bg-canvas">
      <div className="sticky top-2 z-10 mr-2 ml-auto flex w-fit items-center gap-1 rounded-md border bg-background/90 p-0.5 shadow-sm backdrop-blur">
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Zoom out"
          onClick={() => setZoom(Math.max(0.3, scale - 0.1))}
        >
          <MinusIcon />
        </Button>
        <button
          type="button"
          className="w-12 cursor-pointer text-center text-xs tabular-nums"
          onClick={() => setZoom(null)}
          title="Fit to width"
        >
          {Math.round(scale * 100)}%
        </button>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Zoom in"
          onClick={() => setZoom(Math.min(2, scale + 0.1))}
        >
          <PlusIcon />
        </Button>
      </div>
      <div
        className="mx-auto -mt-8 pt-0 pb-10"
        style={{ width: widthPx * scale, height: height * scale + 40 }}
      >
        <div
          className="cv-preview-page relative origin-top-left"
          style={{ transform: `scale(${scale})`, width: widthPx }}
          ref={paper}
        >
          <CvRender cv={deferred.data} design={deferred.design} />
          <div className="cv-page-breaks" data-paper={deferred.design.paper} />
        </div>
      </div>
    </div>
  )
}
