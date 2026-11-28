import Link from "next/link"

import { Button } from "@/ui/button"

export default function NotFound() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 p-8">
      <p className="text-muted-foreground">This CV doesn't exist.</p>
      <Button asChild variant="outline">
        <Link href="/">Back to all CVs</Link>
      </Button>
    </main>
  )
}
