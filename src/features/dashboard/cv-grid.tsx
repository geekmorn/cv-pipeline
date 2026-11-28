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
import { useMemo, useState, useTransition } from "react"
import { toast } from "sonner"

import { CvThumbnail } from "@/features/cv-thumbnail"
import { downloadExport } from "@/features/download"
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

const FILTERS = [
  { id: "all", label: "All" },
  { id: "master", label: "Master" },
  { id: "variant", label: "Variants" },
] as const

type Filter = (typeof FILTERS)[number]["id"]

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
})

export function CvGrid({ cvs }: { cvs: CvSummary[] }) {
  const [filter, setFilter] = useState<Filter>("all")
  const titles = useMemo(
    () => new Map(cvs.map((cv) => [cv.id, cv.title])),
    [cvs],
  )
  const visible = cvs.filter((cv) => filter === "all" || cv.kind === filter)

  if (cvs.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed p-16 text-center">
        <FileTextIcon className="size-8 text-muted-foreground" />
        <p className="font-medium">No CVs yet</p>
        <p className="max-w-sm text-sm text-muted-foreground">
          Import your master CV (PDF, DOCX, text or JSON) to have it parsed into
          sections, or start a blank one.
        </p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-1">
        {FILTERS.map((item) => (
          <Button
            key={item.id}
            size="sm"
            variant={filter === item.id ? "secondary" : "ghost"}
            onClick={() => setFilter(item.id)}
          >
            {item.label}
            <span className="text-muted-foreground">
              {item.id === "all"
                ? cvs.length
                : cvs.filter((cv) => cv.kind === item.id).length}
            </span>
          </Button>
        ))}
      </div>
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(15rem,1fr))] gap-5">
        {visible.map((cv) => (
          <CvCard
            key={cv.id}
            cv={cv}
            parentTitle={cv.parentId ? titles.get(cv.parentId) : undefined}
          />
        ))}
      </ul>
    </div>
  )
}

function CvCard({ cv, parentTitle }: { cv: CvSummary; parentTitle?: string }) {
  const [pending, startTransition] = useTransition()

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
          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
            <Badge variant={cv.kind === "master" ? "default" : "secondary"}>
              {cv.kind}
            </Badge>
            <span>{TEMPLATES[cv.design.template].name}</span>
            <span>·</span>
            <time dateTime={cv.updatedAt.toISOString()}>
              {dateFormat.format(cv.updatedAt)}
            </time>
          </div>
          {parentTitle && (
            <p className="mt-1 line-clamp-1 text-xs text-muted-foreground">
              <GitBranchIcon className="mr-1 inline size-3" />
              {parentTitle}
            </p>
          )}
          {cv.note && (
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
            <DropdownMenuItem
              onSelect={() =>
                run(() =>
                  duplicateCv(cv.id, {
                    asVariant: true,
                    title: `${cv.title} — variant`,
                  }),
                )
              }
            >
              <GitBranchIcon /> New variant
            </DropdownMenuItem>
            <DropdownMenuItem
              onSelect={() =>
                run(() => duplicateCv(cv.id, { asVariant: false }))
              }
            >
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
                if (confirm(`Delete "${cv.title}"? This cannot be undone.`)) {
                  run(() => deleteCv(cv.id))
                }
              }}
            >
              <Trash2Icon /> Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </li>
  )
}
