import { CvGrid } from "@/features/dashboard/cv-grid"
import { ImportCvDialog } from "@/features/dashboard/import-dialog"
import { NewCvDialog } from "@/features/dashboard/new-cv-dialog"
import { listCvs } from "@/server/cv/repository"
import { isLlmConfigured } from "@/server/llm/model"

export const dynamic = "force-dynamic"

export default async function DashboardPage() {
  const cvs = await listCvs()
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Your CVs</h1>
          <p className="text-sm text-muted-foreground">
            Start from scratch or import a master CV, then branch variants for
            each role.
          </p>
        </div>
        <div className="flex gap-2">
          <ImportCvDialog llmConfigured={isLlmConfigured()} />
          <NewCvDialog />
        </div>
      </div>
      <CvGrid cvs={cvs} />
    </main>
  )
}
