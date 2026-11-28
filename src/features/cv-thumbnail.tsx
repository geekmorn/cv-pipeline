import type { CvDesign, CvDocument } from "@/domain/cv"
import { cn } from "@/lib/cn"
import { CvRender } from "@/templates/templates"

/** First page of a CV, scaled down. `scale` × 210mm = rendered width */
export function CvThumbnail({
  cv,
  design,
  scale = 0.32,
  className,
}: {
  cv: CvDocument
  design: CvDesign
  scale?: number
  className?: string
}) {
  return (
    <div
      aria-hidden
      inert
      className={cn("relative overflow-hidden bg-white", className)}
      style={{ width: `${210 * scale}mm`, height: `${297 * scale}mm` }}
    >
      <div
        className="pointer-events-none absolute top-0 left-0 origin-top-left select-none"
        style={{ transform: `scale(${scale})` }}
      >
        <CvRender cv={cv} design={design} />
      </div>
    </div>
  )
}
