"use client"

import {
  ArrowLeftIcon,
  CheckIcon,
  CloudIcon,
  CopyIcon,
  DownloadIcon,
  FileJsonIcon,
  FileTextIcon,
  GitBranchIcon,
  LoaderCircleIcon,
  MoreHorizontalIcon,
  PrinterIcon,
  Redo2Icon,
  Trash2Icon,
  TriangleAlertIcon,
  Undo2Icon,
} from "lucide-react"
import Link from "next/link"
import { useEffect, useEffectEvent, useState, useTransition } from "react"
import { toast } from "sonner"

import type { CvDesign, CvDocument } from "@/domain/cv"
import { downloadExport, type ExportFormat } from "@/features/download"
import { cn } from "@/lib/cn"
import { deleteCv, duplicateCv, updateCvMeta } from "@/server/cv/actions"
import type { CvKind } from "@/server/db/schema"
import { Badge } from "@/ui/badge"
import { Button } from "@/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/ui/dropdown-menu"
import { Textarea } from "@/ui/input"

import { ContentPanel } from "./content-panel"
import { DesignPanel } from "./design-panel"
import { Preview } from "./preview"
import { SourcePanel } from "./source-panel"
import { type SaveStatus, useCvEditor } from "./use-cv-editor"

export type EditorCv = {
  id: string
  title: string
  kind: CvKind
  note: string
  data: CvDocument
  design: CvDesign
  sourceName: string | null
  sourceText: string | null
  updatedAt: number
  parent: { id: string; title: string } | null
}

type Tab = "content" | "design" | "source"

export function Editor({
  cv,
  llmConfigured,
}: {
  cv: EditorCv
  llmConfigured: boolean
}) {
  const editor = useCvEditor(cv.id, { data: cv.data, design: cv.design })
  const [tab, setTab] = useState<Tab>("content")

  // ⌘Z / ⌘⇧Z outside text fields (inputs keep their native undo)
  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    const target = event.target as HTMLElement
    if (target.closest("input, textarea, select, [contenteditable]")) return
    if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== "z")
      return
    event.preventDefault()
    if (event.shiftKey) editor.redo()
    else editor.undo()
  })
  useEffect(() => {
    const listener = (event: KeyboardEvent) => onKeyDown(event)
    window.addEventListener("keydown", listener)
    return () => window.removeEventListener("keydown", listener)
  }, [])

  const tabs: { id: Tab; label: string }[] = [
    { id: "content", label: "Content" },
    { id: "design", label: "Design" },
    ...(cv.sourceText ? [{ id: "source" as const, label: "Source" }] : []),
  ]

  return (
    <div className="flex h-[calc(100svh-3rem)] flex-col">
      <Toolbar cv={cv} status={editor.status} editor={editor} />
      <div className="grid min-h-0 flex-1 lg:grid-cols-[minmax(26rem,1fr)_minmax(0,1.1fr)]">
        <div className="flex min-h-0 flex-col border-r">
          <nav className="flex shrink-0 gap-1 border-b px-3 py-2">
            {tabs.map((item) => (
              <Button
                key={item.id}
                size="sm"
                variant={tab === item.id ? "secondary" : "ghost"}
                onClick={() => setTab(item.id)}
              >
                {item.label}
              </Button>
            ))}
          </nav>
          <div className="min-h-0 flex-1 overflow-y-auto p-4">
            {tab === "content" && <ContentPanel editor={editor} />}
            {tab === "design" && <DesignPanel editor={editor} />}
            {tab === "source" && cv.sourceText && (
              <SourcePanel
                id={cv.id}
                sourceName={cv.sourceName}
                sourceText={cv.sourceText}
                llmConfigured={llmConfigured}
                onBeforeReparse={editor.flush}
                onReparsed={editor.replaceData}
              />
            )}
          </div>
        </div>
        <div className="hidden min-h-0 lg:block">
          <Preview doc={editor.doc} />
        </div>
      </div>
    </div>
  )
}

function SaveIndicator({ status }: { status: SaveStatus }) {
  const map = {
    saved: { icon: CheckIcon, label: "Saved" },
    dirty: { icon: CloudIcon, label: "Unsaved" },
    saving: { icon: LoaderCircleIcon, label: "Saving…" },
    error: { icon: TriangleAlertIcon, label: "Not saved" },
  } as const
  const { icon: Icon, label } = map[status]
  return (
    <span
      className={cn(
        "flex items-center gap-1 text-xs text-muted-foreground",
        status === "error" && "text-destructive",
      )}
    >
      <Icon className={cn("size-3.5", status === "saving" && "animate-spin")} />
      {label}
    </span>
  )
}

function Toolbar({
  cv,
  status,
  editor,
}: {
  cv: EditorCv
  status: SaveStatus
  editor: ReturnType<typeof useCvEditor>
}) {
  const [title, setTitle] = useState(cv.title)
  const [note, setNote] = useState(cv.note)
  const [pending, startTransition] = useTransition()

  const saveMeta = (
    patch: Partial<{ title: string; note: string; kind: CvKind }>,
  ) =>
    startTransition(async () => {
      const result = await updateCvMeta(cv.id, {
        title: patch.title ?? title,
        note: patch.note ?? note,
        kind: patch.kind ?? cv.kind,
      })
      if (!result.ok) toast.error(result.error)
    })

  const navigateAction = (action: () => Promise<unknown>) =>
    startTransition(async () => {
      await editor.flush()
      await action()
    })

  // Exports read the stored CV, so pending edits are saved first
  const download = (format: ExportFormat) =>
    void editor.flush().then(() => downloadExport(cv.id, format))

  return (
    <div className="flex shrink-0 flex-wrap items-center gap-2 border-b px-3 py-2">
      <Button asChild variant="ghost" size="icon-sm" aria-label="All CVs">
        <Link href="/">
          <ArrowLeftIcon />
        </Link>
      </Button>
      <input
        aria-label="CV title"
        className="min-w-0 flex-1 basis-40 truncate rounded bg-transparent px-1 py-1 font-medium outline-none hover:bg-accent/50 focus:bg-accent/50"
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        onBlur={() => title.trim() && title !== cv.title && saveMeta({ title })}
        onKeyDown={(event) =>
          event.key === "Enter" && event.currentTarget.blur()
        }
      />
      <Badge variant={cv.kind === "master" ? "default" : "secondary"}>
        {cv.kind}
      </Badge>
      {cv.parent && (
        <Link
          href={`/cv/${cv.parent.id}`}
          className="hidden items-center gap-1 text-xs text-muted-foreground hover:text-foreground sm:flex"
        >
          <GitBranchIcon className="size-3" /> {cv.parent.title}
        </Link>
      )}
      <SaveIndicator status={status} />
      <div className="flex">
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Undo"
          disabled={!editor.canUndo}
          onClick={editor.undo}
        >
          <Undo2Icon />
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Redo"
          disabled={!editor.canRedo}
          onClick={editor.redo}
        >
          <Redo2Icon />
        </Button>
      </div>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button size="sm">
            <DownloadIcon /> Download
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => download("pdf")}>
            <FileTextIcon /> PDF
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <a
              href={`/print/${cv.id}?print=1`}
              target="_blank"
              rel="noreferrer"
            >
              <PrinterIcon /> Print from browser
            </a>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => download("md")}>
            <FileTextIcon /> Markdown
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => download("json")}>
            <FileJsonIcon /> JSON (re-importable)
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="More"
            disabled={pending}
          >
            <MoreHorizontalIcon />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-72">
          <DropdownMenuItem
            onSelect={() =>
              navigateAction(() =>
                duplicateCv(cv.id, {
                  asVariant: true,
                  title: `${title} — variant`,
                }),
              )
            }
          >
            <GitBranchIcon /> New variant from this CV
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={() =>
              navigateAction(() => duplicateCv(cv.id, { asVariant: false }))
            }
          >
            <CopyIcon /> Duplicate
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={() =>
              saveMeta({ kind: cv.kind === "master" ? "variant" : "master" })
            }
          >
            <GitBranchIcon /> Mark as{" "}
            {cv.kind === "master" ? "variant" : "master"}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuLabel>Note (e.g. target job)</DropdownMenuLabel>
          <div
            className="px-2 pb-2"
            onKeyDown={(event) => event.stopPropagation()}
          >
            <Textarea
              rows={2}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              onBlur={() => note !== cv.note && saveMeta({ note })}
            />
          </div>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            variant="destructive"
            onSelect={() => {
              if (confirm(`Delete "${cv.title}"? This cannot be undone.`)) {
                startTransition(() => deleteCv(cv.id, true))
              }
            }}
          >
            <Trash2Icon /> Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}
