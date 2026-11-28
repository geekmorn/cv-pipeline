"use client"

import { Label as LabelPrimitive } from "radix-ui"
import type { ComponentProps, ReactNode } from "react"

import { cn } from "@/lib/cn"

export function Label({
  className,
  ...props
}: ComponentProps<typeof LabelPrimitive.Root>) {
  return (
    <LabelPrimitive.Root
      className={cn(
        "text-xs font-medium text-muted-foreground select-none",
        className,
      )}
      {...props}
    />
  )
}

/** Label + control + optional hint, stacked */
export function Field({
  label,
  hint,
  className,
  children,
  htmlFor,
}: {
  label: ReactNode
  hint?: ReactNode
  className?: string
  children: ReactNode
  htmlFor?: string
}) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-1.5", className)}>
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  )
}
