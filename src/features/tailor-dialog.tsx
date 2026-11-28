"use client"

import { LoaderCircleIcon } from "lucide-react"
import { useState, useTransition } from "react"

import { tailorCv } from "@/server/cv/actions"
import { Button } from "@/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/ui/dialog"
import { Input } from "@/ui/input"
import { Field } from "@/ui/label"

/**
 * "Tailor for a job": copies a CV into a new one that targets a job. The new
 * CV is grouped under the base CV; `baseTitle` names it in the default title.
 */
export function TailorDialog({
  source,
  baseTitle,
  open,
  onOpenChange,
  beforeSubmit,
}: {
  source: { id: string; title: string }
  baseTitle: string
  open: boolean
  onOpenChange: (open: boolean) => void
  /** e.g. flush unsaved editor changes before the copy is made */
  beforeSubmit?: () => Promise<unknown>
}) {
  const [target, setTarget] = useState("")
  const [customTitle, setCustomTitle] = useState<string>()
  const [error, setError] = useState<string>()
  const [pending, startTransition] = useTransition()

  const title =
    customTitle ?? (target.trim() ? `${baseTitle} — ${target.trim()}` : "")

  const submit = () =>
    startTransition(async () => {
      setError(undefined)
      try {
        await beforeSubmit?.()
        const result = await tailorCv(source.id, { target, title })
        if (!result.ok) setError(result.error)
      } catch (caught) {
        // redirect() inside a server action surfaces as a navigation, not an error
        if (caught instanceof Error && caught.message !== "NEXT_REDIRECT") {
          setError(caught.message)
        }
      }
    })

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Tailor for a job</DialogTitle>
          <DialogDescription>
            Makes a copy of “{source.title}” to adjust for one application. It
            stays grouped under “{baseTitle}”; later edits to either CV don’t
            affect the other.
          </DialogDescription>
        </DialogHeader>
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault()
            submit()
          }}
        >
          <Field label="Job / company" htmlFor="tailor-target">
            <Input
              id="tailor-target"
              placeholder="e.g. Senior Backend Engineer at Stripe"
              value={target}
              onChange={(event) => setTarget(event.target.value)}
              autoFocus
              required
            />
          </Field>
          <Field label="CV name" htmlFor="tailor-title">
            <Input
              id="tailor-title"
              value={title}
              onChange={(event) => setCustomTitle(event.target.value)}
              required
            />
          </Field>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <DialogFooter>
            <Button type="submit" disabled={pending || !target.trim()}>
              {pending && <LoaderCircleIcon className="animate-spin" />}
              Create tailored CV
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
