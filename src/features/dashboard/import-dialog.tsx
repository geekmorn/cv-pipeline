"use client"

import { FileUpIcon, LoaderCircleIcon, UploadIcon } from "lucide-react"
import { useActionState, useState } from "react"

import { cn } from "@/lib/cn"
import { importCv, type ImportState } from "@/server/cv/actions"
import { Button } from "@/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/ui/dialog"
import { Input, Textarea } from "@/ui/input"
import { Field } from "@/ui/label"

const ACCEPT =
  ".pdf,.docx,.txt,.md,.json,application/pdf,text/plain,application/json"

export function ImportCvDialog({ llmConfigured }: { llmConfigured: boolean }) {
  const [state, formAction, pending] = useActionState<ImportState, FormData>(
    importCv,
    undefined,
  )
  const [fileName, setFileName] = useState<string>()
  const [dragging, setDragging] = useState(false)

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline">
          <UploadIcon /> Import CV
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>Import CV</DialogTitle>
          <DialogDescription>
            PDF, DOCX and text are parsed into sections by an LLM, keeping your
            wording. JSON (cv-studio export or JSON Resume) is imported as is.
          </DialogDescription>
        </DialogHeader>
        {!llmConfigured && (
          <p className="rounded-md border border-amber-500/40 bg-amber-500/10 p-3 text-xs">
            No LLM key configured: only JSON imports work. Set{" "}
            <code>OPENAI_API_KEY</code> (or <code>LLM_PROVIDER=anthropic</code>{" "}
            + <code>ANTHROPIC_API_KEY</code>) in <code>.env</code>.
          </p>
        )}
        <form action={formAction} className="flex flex-col gap-4">
          <label
            onDragOver={(event) => {
              event.preventDefault()
              setDragging(true)
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={() => setDragging(false)}
            className={cn(
              "relative flex cursor-pointer flex-col items-center gap-2 rounded-lg border border-dashed p-8 text-center text-sm transition-colors hover:bg-accent/50",
              dragging && "border-ring bg-accent/50",
            )}
          >
            <FileUpIcon className="size-6 text-muted-foreground" />
            {fileName ? (
              <span className="font-medium">{fileName}</span>
            ) : (
              <span>
                Drop a file here or <span className="underline">browse</span>
              </span>
            )}
            <span className="text-xs text-muted-foreground">
              PDF · DOCX · TXT · MD · JSON, up to 10 MB
            </span>
            <input
              type="file"
              name="file"
              accept={ACCEPT}
              className="absolute inset-0 cursor-pointer opacity-0"
              onChange={(event) => setFileName(event.target.files?.[0]?.name)}
            />
          </label>
          <Field label="…or paste the text" htmlFor="import-text">
            <Textarea
              id="import-text"
              name="text"
              rows={5}
              className="max-h-60"
              placeholder="Paste your CV here"
            />
          </Field>
          <Field label="Title (optional)" htmlFor="import-title">
            <Input
              id="import-title"
              name="title"
              placeholder="Defaults to the job title in the CV"
            />
          </Field>
          {state?.error && (
            <p className="text-sm text-destructive" role="alert">
              {state.error}
            </p>
          )}
          <DialogFooter className="items-center">
            {pending && (
              <span className="text-xs text-muted-foreground">
                Parsing usually takes 15–60 s
              </span>
            )}
            <Button type="submit" disabled={pending}>
              {pending && <LoaderCircleIcon className="animate-spin" />}
              {pending ? "Importing…" : "Import"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
