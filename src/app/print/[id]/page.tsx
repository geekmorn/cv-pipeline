import { notFound } from "next/navigation"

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

  const pageCss = `@page { size: ${cv.design.paper}; margin: 14mm 16mm; }
html, body { background: #fff; }`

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
