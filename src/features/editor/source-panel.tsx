"use client"

import { LoaderCircleIcon, RefreshCwIcon } from "lucide-react"
import { useTransition } from "react"
import { toast } from "sonner"

import type { CvDocument } from "@/domain/cv"
import { reparseCv } from "@/server/cv/actions"
import { Button } from "@/ui/button"

export function SourcePanel({
  id,
  sourceName,
  sourceText,
  llmConfigured,
  onBeforeReparse,
  onReparsed,
}: {
  id: string
  sourceName: string | null
  sourceText: string
  llmConfigured: boolean
  onBeforeReparse: () => Promise<void>
  onReparsed: (data: CvDocument) => void
}) {
  const [pending, startTransition] = useTransition()
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold">Imported source</h2>
          <p className="text-xs text-muted-foreground">
            {sourceName ?? "Pasted text"} · text as it was extracted
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          disabled={pending || !llmConfigured}
          title={llmConfigured ? undefined : "No LLM key configured"}
          onClick={() => {
            if (
              !confirm(
                "Re-parse the source? Current content will be replaced; Undo brings it back until you reload.",
              )
            )
              return
            startTransition(async () => {
              await onBeforeReparse()
              const result = await reparseCv(id)
              if (result.ok) {
                onReparsed(result.data)
                toast.success("Re-parsed from source")
              } else
                toast.error("Re-parse failed", { description: result.error })
            })
          }}
        >
          {pending ? (
            <LoaderCircleIcon className="animate-spin" />
          ) : (
            <RefreshCwIcon />
          )}
          Re-parse with AI
        </Button>
      </div>
      <pre className="max-h-[70svh] overflow-auto rounded-lg border bg-muted/40 p-3 font-mono text-xs leading-relaxed whitespace-pre-wrap">
        {sourceText}
      </pre>
    </div>
  )
}
