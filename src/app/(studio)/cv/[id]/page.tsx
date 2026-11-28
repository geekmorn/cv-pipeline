import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { Editor } from "@/features/editor/editor"
import { getCv, listCvs } from "@/server/cv/repository"
import { isLlmConfigured } from "@/server/llm/model"

export const dynamic = "force-dynamic"

type Props = PageProps<"/cv/[id]">

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const cv = await getCv((await params).id)
  return { title: cv?.title ?? "Not found" }
}

export default async function CvPage({ params }: Props) {
  const { id } = await params
  const cv = await getCv(id)
  if (!cv) notFound()
  const parent = cv.parentId
    ? (await listCvs()).find((row) => row.id === cv.parentId)
    : undefined

  return (
    <Editor
      key={cv.id}
      cv={{
        id: cv.id,
        title: cv.title,
        kind: cv.kind,
        note: cv.note,
        data: cv.data,
        design: cv.design,
        sourceName: cv.sourceName,
        sourceText: cv.sourceText,
        updatedAt: cv.updatedAt.getTime(),
        parent: parent ? { id: parent.id, title: parent.title } : null,
      }}
      llmConfigured={isLlmConfigured()}
    />
  )
}
