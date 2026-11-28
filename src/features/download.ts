"use client"

import { toast } from "sonner"

export type ExportFormat = "pdf" | "md" | "json"

function filenameFrom(response: Response, fallback: string) {
  const header = response.headers.get("content-disposition") ?? ""
  return /filename="([^"]+)"/.exec(header)?.[1] ?? fallback
}

/** Fetches an export and saves it; errors (e.g. no Chromium) become toasts */
export async function downloadExport(id: string, format: ExportFormat) {
  const run = async () => {
    const response = await fetch(`/api/cv/${id}/export?format=${format}`)
    if (!response.ok) throw new Error(await response.text())
    const url = URL.createObjectURL(await response.blob())
    const link = document.createElement("a")
    link.href = url
    link.download = filenameFrom(response, `cv.${format}`)
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 10_000)
  }
  if (format !== "pdf")
    return run().catch((error: Error) => toast.error(error.message))
  toast.promise(run(), {
    loading: "Rendering PDF…",
    success: "PDF downloaded",
    error: (error: Error) => ({
      message: "PDF export failed",
      description: error.message,
    }),
  })
}
