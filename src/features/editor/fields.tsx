"use client"

import {
  ArrowDownIcon,
  ArrowUpIcon,
  ChevronDownIcon,
  GripVerticalIcon,
  PlusIcon,
  Trash2Icon,
} from "lucide-react"
import {
  type ComponentProps,
  type KeyboardEvent,
  type ReactNode,
  useRef,
  useState,
} from "react"

import { type CvBullet, newBullet, parseDateInput } from "@/domain/cv"
import { cn } from "@/lib/cn"
import { Button } from "@/ui/button"
import { fieldClass, Input, Textarea } from "@/ui/input"

/**
 * Inputs that keep what the user is typing locally and commit a normalized
 * value. When the value changes from outside (undo, re-parse) the text is
 * re-synced during render, the "adjust state on prop change" pattern.
 */
function useSyncedText<T>(
  value: T,
  format: (value: T) => string,
  equals: (text: string, value: T) => boolean,
) {
  const [text, setText] = useState(() => format(value))
  const [seen, setSeen] = useState(value)
  if (seen !== value) {
    setSeen(value)
    if (!equals(text, value)) setText(format(value))
  }
  return [text, setText] as const
}

export function DateInput({
  value,
  onChange,
  className,
  ...props
}: Omit<ComponentProps<"input">, "value" | "onChange"> & {
  value: string
  onChange: (value: string) => void
}) {
  const [text, setText] = useSyncedText(
    value,
    (v) => v,
    (t, v) => parseDateInput(t) === v,
  )
  const invalid = parseDateInput(text) === null
  return (
    <Input
      {...props}
      value={text}
      placeholder="YYYY-MM"
      aria-invalid={invalid || undefined}
      title={invalid ? "Use YYYY, YYYY-MM, MM/YYYY or Mar 2021" : undefined}
      className={cn("tabular-nums", className)}
      onChange={(event) => {
        setText(event.target.value)
        const parsed = parseDateInput(event.target.value)
        if (parsed !== null) onChange(parsed)
      }}
      onBlur={() => {
        const parsed = parseDateInput(text)
        if (parsed !== null) setText(parsed)
      }}
    />
  )
}

const splitTags = (text: string) =>
  text
    .split(/[,;\n]/)
    .map((tag) => tag.trim())
    .filter(Boolean)

const sameList = (a: string[], b: string[]) =>
  a.length === b.length && a.every((item, i) => item === b[i])

/** Comma-separated list, e.g. a tech stack */
export function TagsInput({
  value,
  onChange,
  ...props
}: Omit<ComponentProps<"input">, "value" | "onChange"> & {
  value: string[]
  onChange: (value: string[]) => void
}) {
  const [text, setText] = useSyncedText(
    value,
    (v) => v.join(", "),
    (t, v) => sameList(splitTags(t), v),
  )
  return (
    <Input
      {...props}
      value={text}
      onChange={(event) => {
        setText(event.target.value)
        const tags = splitTags(event.target.value)
        if (!sameList(tags, value)) onChange(tags)
      }}
      onBlur={() => setText(value.join(", "))}
    />
  )
}

/** Cmd/Ctrl+B wraps the selection in `**` */
function toggleBold(
  element: HTMLTextAreaElement,
  commit: (value: string) => void,
) {
  const { selectionStart: start, selectionEnd: end, value } = element
  const selected = value.slice(start, end)
  const before = value.slice(0, start)
  const after = value.slice(end)
  let next: string
  let cursor: [number, number]
  if (before.endsWith("**") && after.startsWith("**")) {
    next = before.slice(0, -2) + selected + after.slice(2)
    cursor = [start - 2, end - 2]
  } else {
    next = `${before}**${selected}**${after}`
    cursor = [start + 2, end + 2]
  }
  commit(next)
  requestAnimationFrame(() => element.setSelectionRange(...cursor))
}

export function RichTextarea({
  value,
  onChange,
  onKeyDown,
  ...props
}: Omit<ComponentProps<"textarea">, "value" | "onChange"> & {
  value: string
  onChange: (value: string) => void
}) {
  return (
    <Textarea
      {...props}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      onKeyDown={(event) => {
        if (
          (event.metaKey || event.ctrlKey) &&
          event.key.toLowerCase() === "b"
        ) {
          event.preventDefault()
          toggleBold(event.currentTarget, onChange)
          return
        }
        onKeyDown?.(event)
      }}
    />
  )
}

/**
 * One textarea per bullet. Enter adds a bullet below, Backspace on an empty
 * one removes it, Alt+↑/↓ moves it. Pasting several lines splits them.
 */
export function BulletsEditor({
  bullets,
  onChange,
  placeholder = "Achievement with a number: what, how, result",
}: {
  bullets: CvBullet[]
  onChange: (bullets: CvBullet[]) => void
  placeholder?: string
}) {
  const refs = useRef(new Map<string, HTMLTextAreaElement>())
  const [focusId, setFocusId] = useState<string>()

  const focus = (id: string | undefined) => {
    if (!id) return
    requestAnimationFrame(() => refs.current.get(id)?.focus())
  }

  const insertAfter = (index: number, texts: string[] = [""]) => {
    const created = texts.map((text) => newBullet(text))
    onChange([
      ...bullets.slice(0, index + 1),
      ...created,
      ...bullets.slice(index + 1),
    ])
    setFocusId(created.at(-1)?.id)
  }

  const move = (index: number, delta: number) => {
    const target = index + delta
    if (target < 0 || target >= bullets.length) return
    const next = [...bullets]
    ;[next[index], next[target]] = [next[target]!, next[index]!]
    onChange(next)
    focus(bullets[index]?.id)
  }

  const onKeyDown =
    (index: number) => (event: KeyboardEvent<HTMLTextAreaElement>) => {
      const bullet = bullets[index]!
      if (
        event.key === "Enter" &&
        !event.shiftKey &&
        !event.nativeEvent.isComposing
      ) {
        event.preventDefault()
        insertAfter(index)
      } else if (
        event.key === "Backspace" &&
        bullet.text === "" &&
        bullets.length > 0
      ) {
        event.preventDefault()
        onChange(bullets.filter((b) => b.id !== bullet.id))
        focus(bullets[index - 1]?.id ?? bullets[index + 1]?.id)
      } else if (
        event.altKey &&
        (event.key === "ArrowUp" || event.key === "ArrowDown")
      ) {
        event.preventDefault()
        move(index, event.key === "ArrowUp" ? -1 : 1)
      }
    }

  return (
    <div className="flex flex-col gap-1.5">
      {bullets.map((bullet, index) => (
        <div key={bullet.id} className="group/bullet flex items-start gap-1">
          <span className="mt-2.5 size-1.5 shrink-0 rounded-full bg-muted-foreground/60" />
          <RichTextarea
            ref={(element) => {
              if (element) refs.current.set(bullet.id, element)
              else refs.current.delete(bullet.id)
            }}
            autoFocus={bullet.id === focusId}
            rows={1}
            value={bullet.text}
            placeholder={placeholder}
            className="min-h-9 resize-none"
            onChange={(text) =>
              onChange(
                bullets.map((b) => (b.id === bullet.id ? { ...b, text } : b)),
              )
            }
            onKeyDown={onKeyDown(index)}
            onPaste={(event) => {
              const lines = event.clipboardData
                .getData("text")
                .split(/\r?\n/)
                .map((line) => line.replace(/^\s*[-•*–·]\s*/, "").trim())
                .filter(Boolean)
              if (lines.length < 2) return
              event.preventDefault()
              const [first, ...rest] = lines
              const merged = bullets.map((b) =>
                b.id === bullet.id
                  ? { ...b, text: (b.text + first).trim() }
                  : b,
              )
              const created = rest.map((text) => newBullet(text))
              onChange([
                ...merged.slice(0, index + 1),
                ...created,
                ...merged.slice(index + 1),
              ])
            }}
          />
          <Button
            variant="ghost"
            size="icon-sm"
            className="mt-1 opacity-0 group-focus-within/bullet:opacity-100 group-hover/bullet:opacity-100"
            aria-label="Remove bullet"
            onClick={() => onChange(bullets.filter((b) => b.id !== bullet.id))}
          >
            <Trash2Icon />
          </Button>
        </div>
      ))}
      <Button
        variant="ghost"
        size="sm"
        className="self-start text-muted-foreground"
        onClick={() => insertAfter(bullets.length - 1)}
      >
        <PlusIcon /> Bullet
      </Button>
    </div>
  )
}

/** A collapsible item inside a list section, with move/remove controls */
export function ItemCard({
  title,
  subtitle,
  index,
  count,
  defaultOpen,
  onMove,
  onRemove,
  children,
}: {
  title: string
  subtitle?: string
  index: number
  count: number
  defaultOpen?: boolean
  onMove: (delta: number) => void
  onRemove: () => void
  children: ReactNode
}) {
  const [open, setOpen] = useState(defaultOpen ?? false)
  return (
    <div className="rounded-lg border bg-background">
      <div className="flex items-center gap-1 py-1 pr-1 pl-2">
        <GripVerticalIcon className="size-3.5 shrink-0 text-muted-foreground/50" />
        <button
          type="button"
          className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 py-1.5 text-left text-sm"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
        >
          <ChevronDownIcon
            className={cn(
              "size-4 shrink-0 text-muted-foreground transition-transform",
              !open && "-rotate-90",
            )}
          />
          <span className="truncate font-medium">{title || "Untitled"}</span>
          {subtitle && (
            <span className="truncate text-muted-foreground">{subtitle}</span>
          )}
        </button>
        <Button
          variant="ghost"
          size="icon-sm"
          disabled={index === 0}
          aria-label="Move up"
          onClick={() => onMove(-1)}
        >
          <ArrowUpIcon />
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          disabled={index === count - 1}
          aria-label="Move down"
          onClick={() => onMove(1)}
        >
          <ArrowDownIcon />
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Remove"
          onClick={() => {
            if (confirm(`Remove "${title || "this item"}"?`)) onRemove()
          }}
        >
          <Trash2Icon />
        </Button>
      </div>
      {open && (
        <div className="flex flex-col gap-3 border-t p-3">{children}</div>
      )}
    </div>
  )
}

export function Grid({ className, ...props }: ComponentProps<"div">) {
  return (
    <div className={cn("grid gap-3 sm:grid-cols-2", className)} {...props} />
  )
}

export { fieldClass }
