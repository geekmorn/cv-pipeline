import { FileTextIcon } from "lucide-react"
import Link from "next/link"
import type { ReactNode } from "react"

import { ThemeToggle } from "@/ui/theme-toggle"

export default function StudioLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-svh flex-col">
      <header className="sticky top-0 z-40 flex h-12 shrink-0 items-center justify-center gap-2 border-b bg-background/80 px-4 backdrop-blur">
        <Link
          href="/"
          className="flex items-center gap-2 text-sm font-semibold"
        >
          <FileTextIcon className="size-4" />
          CV Pipeline
        </Link>
        <ThemeToggle />
      </header>
      <div className="flex min-h-0 flex-1 flex-col">{children}</div>
    </div>
  )
}
