"use client"

import {
  CopyIcon,
  DownloadIcon,
  FileTextIcon,
  GitBranchIcon,
  MoreHorizontalIcon,
  Trash2Icon,
} from "lucide-react"
import Link from "next/link"
import { useState, useTransition } from "react"
import { toast } from "sonner"

import { CvThumbnail } from "@/features/cv-thumbnail"
import { downloadExport } from "@/features/download"
import { TailorDialog } from "@/features/tailor-dialog"
import { cn } from "@/lib/cn"
import { deleteCv, duplicateCv } from "@/server/cv/actions"
import type { CvSummary } from "@/server/cv/repository"
import { TEMPLATES } from "@/templates/templates"
import { Badge } from "@/ui/badge"
import { Button } from "@/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/ui/dropdown-menu"

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
})

type Group = { base: CvSummary; tailored: CvSummary[] }

/**
 * Base CVs with their tailored CVs. `cvs` comes newest first, so groups are
 * ordered by their most recently edited CV. A tailored CV whose base was
 * deleted cannot happen (the link is cleared), but would show as a base.
 */
function groupCvs(cvs: CvSummary[]): Group[] {
  const ids = new Set(cvs.map((cv) => cv.id))
  const groups = new Map<string, Group>()
  for (const cv of cvs) {
    if (cv.parentId && ids.has(cv.parentId)) continue
    groups.set(cv.id, { base: cv, tailored: [] })
  }
  const order: string[] = []
  for (const cv of cvs) {
    const baseId = cv.parentId && ids.has(cv.parentId) ? cv.parentId : cv.id
    if (!order.includes(baseId)) order.push(baseId)
    if (baseId !== cv.id) groups.get(baseId)?.tailored.push(cv)
  }
  return order.flatMap((id) => groups.get(id) ?? [])
}

export function CvGrid({ cvs }: { cvs: CvSummary[] }) {
  if (cvs.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed p-16 text-center">
        <FileTextIcon className="size-8 text-muted-foreground" />
        <p className="font-medium">No CVs yet</p>
        <p className="max-w-sm text-sm text-muted-foreground">
          Import your CV (PDF, DOCX, text or JSON) to have it parsed into
          sections, or start a blank one.
        </p>
      </div>
    )
  }

  // One grid: each base CV is followed by its tailored CVs
  return (
    <ul className="grid grid-cols-[repeat(auto-fill,minmax(15rem,1fr))] gap-5">
      {groupCvs(cvs).flatMap(({ base, tailored }) => [
        <CvCard
          key={base.id}
          cv={base}
          baseTitle={base.title}
          tailoredCount={tailored.length}
        />,
        ...tailored.map((cv) => (
          <CvCard key={cv.id} cv={cv} baseTitle={base.title} />
        )),
      ])}
    </ul>
  )
}

function CvCard({
  cv,
  baseTitle,
  tailoredCount = 0,
}: {
  cv: CvSummary
  baseTitle: string
  tailoredCount?: number
}) {
  const [pending, startTransition] = useTransition()
  const [tailoring, setTailoring] = useState(false)
  const isTailored = cv.parentId !== null

  const run = (action: () => Promise<unknown>) =>
    startTransition(async () => {
      try {
        await action()
      } catch (error) {
        // redirect() inside a server action surfaces as a navigation, not an error
        if (error instanceof Error && error.message !== "NEXT_REDIRECT") {
          toast.error(error.message)
        }
      }
    })

  return (
    <li
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-xl border bg-card transition-shadow hover:shadow-md",
        pending && "opacity-60",
      )}
    >
      {/* Not a link itself: the CV inside has links, and the title link
          below stretches over the whole card */}
      <div className="flex justify-center overflow-hidden border-b bg-canvas px-4 pt-4">
        <CvThumbnail
          cv={cv.data}
          design={cv.design}
          scale={0.28}
          className="-mb-16 rounded-t-sm shadow-sm transition-transform group-hover:-translate-y-1"
        />
      </div>
      <div className="flex items-start gap-2 p-3">
        <div className="min-w-0 flex-1">
          <Link
            href={`/cv/${cv.id}`}
            className="line-clamp-1 font-medium after:absolute after:inset-0 after:content-['']"
          >
            {cv.title}
          </Link>
          {isTailored && cv.note && (
            <p className="mt-0.5 line-clamp-2 text-xs">{cv.note}</p>
          )}
          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
            {isTailored && <Badge variant="secondary">Tailored</Badge>}
            <span>{TEMPLATES[cv.design.template].name}</span>
            <span>·</span>
            <time dateTime={cv.updatedAt.toISOString()}>
              {dateFormat.format(cv.updatedAt)}
            </time>
          </div>
          {isTailored && (
            <p className="mt-1 line-clamp-1 text-xs text-muted-foreground">
              <GitBranchIcon className="mr-1 inline size-3" />
              from {baseTitle}
            </p>
          )}
          {!isTailored && cv.note && (
            <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
              {cv.note}
            </p>
          )}
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon-sm"
              className="relative z-10"
              aria-label="Actions"
            >
              <MoreHorizontalIcon />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={() => setTailoring(true)}>
              <GitBranchIcon /> Tailor for a job…
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => run(() => duplicateCv(cv.id))}>
              <CopyIcon /> Duplicate
            </DropdownMenuItem>
            <DropdownMenuItem
              onSelect={() => void downloadExport(cv.id, "pdf")}
            >
              <DownloadIcon /> Download PDF
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              variant="destructive"
              onSelect={() => {
                const orphans = tailoredCount
                  ? ` Its ${tailoredCount} tailored ${tailoredCount === 1 ? "version stays and becomes a base CV" : "versions stay and become base CVs"}.`
                  : ""
                if (
                  confirm(
                    `Delete "${cv.title}"? This cannot be undone.${orphans}`,
                  )
                ) {
                  run(() => deleteCv(cv.id))
                }
              }}
            >
              <Trash2Icon /> Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <TailorDialog
        source={cv}
        baseTitle={baseTitle}
        open={tailoring}
        onOpenChange={setTailoring}
      />
    </li>
  )
}
