"use client"

import { MinusIcon, PlusIcon } from "lucide-react"
import {
  type CSSProperties,
  useDeferredValue,
  useEffect,
  useRef,
  useState,
} from "react"

import { PAGE_MARGIN_MM, PAPER_MM } from "@/domain/cv"
import { CvRender } from "@/templates/templates"
import { Button } from "@/ui/button"

import type { EditorDoc } from "./use-cv-editor"

const MM_TO_PX = 96 / 25.4
/** Space between page columns in the paged layout; never visible */
const COLUMN_GAP_MM = 20
const SHEET_GAP_PX = 20

/**
 * Live preview, split into the pages the PDF will have. The same CvRender
 * the PDF uses is laid out as page-sized columns (see `.cv-paper[data-paged]`);
 * each sheet shows one column through a window the size of the printable area.
 */
export function Preview({ doc }: { doc: EditorDoc }) {
  const deferred = useDeferredValue(doc)
  const container = useRef<HTMLDivElement>(null)
  const firstWindow = useRef<HTMLDivElement>(null)
  const [fit, setFit] = useState(0.8)
  const [zoom, setZoom] = useState<number | null>(null)
  const [pages, setPages] = useState(1)

  const paper = PAPER_MM[deferred.design.paper]
  const contentWidthMm = paper.width - PAGE_MARGIN_MM.x * 2
  const contentHeightMm = paper.height - PAGE_MARGIN_MM.y * 2
  const widthPx = paper.width * MM_TO_PX
  const heightPx = paper.height * MM_TO_PX
  const strideMm = contentWidthMm + COLUMN_GAP_MM
  const scale = zoom ?? fit

  // Fit to width of the pane
  useEffect(() => {
    const pane = container.current
    if (!pane) return
    const observer = new ResizeObserver(() => {
      setFit(Math.min(1.2, (pane.clientWidth - 48) / widthPx))
    })
    observer.observe(pane)
    return () => observer.disconnect()
  }, [widthPx])

  // Page count = number of columns the paper overflows into. Re-measured on
  // any DOM change inside the first sheet and when web fonts finish loading.
  useEffect(() => {
    const target = firstWindow.current
    const paperEl = target?.querySelector<HTMLElement>(".cv-paper")
    if (!target || !paperEl) return
    const measure = () => {
      const stridePx = strideMm * MM_TO_PX
      const gapPx = COLUMN_GAP_MM * MM_TO_PX
      setPages(
        Math.max(1, Math.round((paperEl.scrollWidth + gapPx) / stridePx)),
      )
    }
    const frame = requestAnimationFrame(measure)
    const mutations = new MutationObserver(measure)
    mutations.observe(target, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
    })
    document.fonts.addEventListener("loadingdone", measure)
    return () => {
      cancelAnimationFrame(frame)
      mutations.disconnect()
      document.fonts.removeEventListener("loadingdone", measure)
    }
  }, [strideMm])

  const pagedStyle = {
    "--cv-content-width": `${contentWidthMm}mm`,
    "--cv-content-height": `${contentHeightMm}mm`,
    "--cv-column-gap": `${COLUMN_GAP_MM}mm`,
  } as CSSProperties

  return (
    <div ref={container} className="relative h-full overflow-auto bg-canvas">
      <div className="sticky top-2 z-10 mr-2 ml-auto flex w-fit items-center gap-1 rounded-md border bg-background/90 p-0.5 shadow-sm backdrop-blur">
        <span
          className="px-2 text-xs text-muted-foreground tabular-nums"
          title="Pages in the downloaded PDF"
        >
          {pages} {pages === 1 ? "page" : "pages"}
        </span>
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
        className="mx-auto -mt-8 flex flex-col pb-10"
        style={{ width: widthPx * scale, gap: SHEET_GAP_PX }}
      >
        {Array.from({ length: pages }, (_, index) => (
          <div
            key={index}
            className="relative"
            style={{ width: widthPx * scale, height: heightPx * scale }}
          >
            <div
              className="cv-preview-page absolute top-0 left-0 origin-top-left bg-white"
              style={{
                width: widthPx,
                height: heightPx,
                padding: `${PAGE_MARGIN_MM.y}mm ${PAGE_MARGIN_MM.x}mm`,
                transform: `scale(${scale})`,
              }}
            >
              <div
                ref={index === 0 ? firstWindow : undefined}
                className="overflow-hidden"
                style={{
                  width: `${contentWidthMm}mm`,
                  height: `${contentHeightMm}mm`,
                }}
              >
                <div
                  style={{
                    transform: `translateX(-${index * strideMm}mm)`,
                  }}
                >
                  <CvRender
                    cv={deferred.data}
                    design={deferred.design}
                    paged
                    style={pagedStyle}
                  />
                </div>
              </div>
            </div>
            <span className="absolute -right-1 bottom-1 translate-x-full pl-2 text-[10px] text-muted-foreground tabular-nums">
              {index + 1}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
