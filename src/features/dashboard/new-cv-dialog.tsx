"use client"

import { PlusIcon } from "lucide-react"
import { useFormStatus } from "react-dom"

import { CV_LOCALES, LOCALE_NAMES } from "@/domain/cv"
import { createBlankCv } from "@/server/cv/actions"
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
import { Input, Select } from "@/ui/input"
import { Field } from "@/ui/label"

function SubmitButton() {
  const { pending } = useFormStatus()
  return (
    <Button type="submit" disabled={pending}>
      {pending ? "Creating…" : "Create"}
    </Button>
  )
}

export function NewCvDialog() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button>
          <PlusIcon /> New CV
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New CV</DialogTitle>
          <DialogDescription>
            Start from an empty document, or from an example to see how sections
            look.
          </DialogDescription>
        </DialogHeader>
        <form action={createBlankCv} className="flex flex-col gap-4">
          <Field label="Title" htmlFor="new-title">
            <Input
              id="new-title"
              name="title"
              placeholder="e.g. Backend Engineer"
              autoFocus
            />
          </Field>
          <Field label="CV language" htmlFor="new-locale">
            <Select id="new-locale" name="locale" defaultValue="en">
              {CV_LOCALES.map((locale) => (
                <option key={locale} value={locale}>
                  {LOCALE_NAMES[locale]}
                </option>
              ))}
            </Select>
          </Field>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="example" className="size-4" />
            Fill with example content
          </label>
          <DialogFooter>
            <SubmitButton />
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
