import { notFound } from "next/navigation"

import { PAGE_MARGIN_MM } from "@/domain/cv"
import { getCv } from "@/server/cv/repository"
import { CvRender } from "@/templates/templates"

import { AutoPrint } from "./auto-print"

export const dynamic = "force-dynamic"

/**
 * Bare page for PDF output: headless Chromium prints it (see
 * src/server/export/pdf.ts), or a browser with ?print=1.
 */
export default async function PrintPage({
  params,
  searchParams,
}: PageProps<"/print/[id]">) {
  const { id } = await params
  const { print } = await searchParams
  const cv = await getCv(id)
  if (!cv) notFound()

  // color-scheme: the app theme defaults to dark, and Chromium paints the
  // @page margin area with the dark canvas color unless the scheme is light
  const pageCss = `@page { size: ${cv.design.paper}; margin: ${PAGE_MARGIN_MM.y}mm ${PAGE_MARGIN_MM.x}mm; }
html, body { background: #fff; color-scheme: light !important; }`

  return (
    <>
      <style>{pageCss}</style>
      <title>{cv.title}</title>
      <div className="flex justify-center print:block">
        <CvRender cv={cv.data} design={cv.design} />
      </div>
      {print === "1" && <AutoPrint />}
    </>
  )
}
