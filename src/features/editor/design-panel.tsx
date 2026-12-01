"use client"

import { CheckIcon } from "lucide-react"

import {
  ACCENT_PRESETS,
  FONT_IDS,
  type FontId,
  sampleCv,
  TEMPLATE_IDS,
} from "@/domain/cv"
import { CvThumbnail } from "@/features/cv-thumbnail"
import { cn } from "@/lib/cn"
import { CV_FONTS } from "@/lib/fonts"
import { TEMPLATES } from "@/templates/templates"
import { Select } from "@/ui/input"
import { Field } from "@/ui/label"

import type { CvEditor } from "./use-cv-editor"

export function DesignPanel({ editor }: { editor: CvEditor }) {
  const { design, data } = editor.doc
  const set = editor.updateDesign
  // Thumbnails show this CV when it has content, the example otherwise
  const previewData =
    data.experience.length || data.summary
      ? data
      : { ...sampleCv(), locale: data.locale }

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold">Template</h2>
        <div className="grid grid-cols-3 gap-3">
          {TEMPLATE_IDS.map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => set({ template: id })}
              aria-pressed={design.template === id}
              className={cn(
                "group flex cursor-pointer flex-col gap-2 rounded-lg border p-2 text-left transition-colors hover:bg-accent/50",
                design.template === id && "border-ring ring-1 ring-ring",
              )}
            >
              <div className="flex justify-center overflow-hidden rounded bg-canvas">
                <CvThumbnail
                  cv={previewData}
                  design={{ ...design, template: id }}
                  scale={0.2}
                />
              </div>
              <div>
                <p className="text-sm font-medium">{TEMPLATES[id].name}</p>
                <p className="text-xs text-muted-foreground">
                  {TEMPLATES[id].description}
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold">Accent color</h2>
        <div className="flex flex-wrap items-center gap-2">
          {ACCENT_PRESETS.map((color) => (
            <button
              key={color}
              type="button"
              aria-label={color}
              onClick={() => set({ accent: color })}
              className="flex size-8 cursor-pointer items-center justify-center rounded-full border-2 border-background ring-1 ring-border"
              style={{ backgroundColor: color }}
            >
              {design.accent.toLowerCase() === color && (
                <CheckIcon className="size-4 text-white" />
              )}
            </button>
          ))}
          <label className="flex cursor-pointer items-center gap-2 text-sm text-muted-foreground">
            <input
              type="color"
              value={design.accent}
              onChange={(event) => set({ accent: event.target.value })}
              className="size-8 cursor-pointer rounded-full border-0 bg-transparent p-0"
            />
            Custom
          </label>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        <Field label="Font">
          <Select
            value={design.font}
            onChange={(event) => set({ font: event.target.value as FontId })}
          >
            {FONT_IDS.map((id) => (
              <option key={id} value={id}>
                {CV_FONTS[id].label}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Paper">
          <Select
            value={design.paper}
            onChange={(event) =>
              set({ paper: event.target.value as "A4" | "Letter" })
            }
          >
            <option value="A4">A4</option>
            <option value="Letter">US Letter</option>
          </Select>
        </Field>
        <Field label={`Font size · ${design.fontSize}pt`}>
          <input
            type="range"
            min={8.5}
            max={12.5}
            step={0.25}
            value={design.fontSize}
            onChange={(event) => set({ fontSize: Number(event.target.value) })}
          />
        </Field>
        <Field label={`Spacing · ${Math.round(design.spacing * 100)}%`}>
          <input
            type="range"
            min={0.7}
            max={1.5}
            step={0.05}
            value={design.spacing}
            onChange={(event) => set({ spacing: Number(event.target.value) })}
          />
        </Field>
      </section>

      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          className="size-4"
          checked={design.showStack}
          onChange={(event) => set({ showStack: event.target.checked })}
        />
        Show tech stack under positions and projects
      </label>
    </div>
  )
}
