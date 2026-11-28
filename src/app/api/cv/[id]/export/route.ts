import type { NextRequest } from "next/server"

import { getCv } from "@/server/cv/repository"
import { toMarkdown } from "@/server/export/markdown"
import { PdfRendererUnavailableError, renderPdf } from "@/server/export/pdf"

export const dynamic = "force-dynamic"

function slug(value: string) {
  return (
    value
      .normalize("NFKD")
      .replace(/[^\w\s-]/g, "")
      .trim()
      .replace(/[\s_]+/g, "-")
      .toLowerCase() || "cv"
  )
}

function attachment(body: BodyInit, type: string, filename: string) {
  return new Response(body, {
    headers: {
      "Content-Type": type,
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  })
}

/** GET /api/cv/:id/export?format=pdf|md|json */
export async function GET(
  request: NextRequest,
  { params }: RouteContext<"/api/cv/[id]/export">,
) {
  const { id } = await params
  const cv = await getCv(id)
  if (!cv) return new Response("CV not found", { status: 404 })

  const format = request.nextUrl.searchParams.get("format") ?? "pdf"
  const name = slug(
    cv.data.basics.name ? `${cv.data.basics.name} CV` : cv.title,
  )

  switch (format) {
    case "json":
      return attachment(
        JSON.stringify(cv.data, null, 2),
        "application/json; charset=utf-8",
        `${name}.json`,
      )
    case "md":
      return attachment(
        toMarkdown(cv.data),
        "text/markdown; charset=utf-8",
        `${name}.md`,
      )
    case "pdf": {
      try {
        const url = new URL(`/print/${id}`, request.nextUrl.origin)
        const pdf = await renderPdf(url.toString(), cv.design.paper)
        return attachment(Buffer.from(pdf), "application/pdf", `${name}.pdf`)
      } catch (error) {
        console.error("PDF export failed", error)
        const status = error instanceof PdfRendererUnavailableError ? 503 : 500
        return new Response(
          error instanceof Error ? error.message : "PDF export failed",
          { status },
        )
      }
    }
    default:
      return new Response(`Unknown format: ${format}`, { status: 400 })
  }
}
