"use client"

import type { Draft } from "immer"
import {
  ArrowDownIcon,
  ArrowUpIcon,
  EyeIcon,
  EyeOffIcon,
  PlusIcon,
  Trash2Icon,
} from "lucide-react"
import type { ReactNode } from "react"

import {
  CV_LABELS,
  CV_LOCALES,
  type CvDocument,
  type CvLocale,
  formatPeriod,
  isBuiltinSection,
  LOCALE_NAMES,
  newCertification,
  newCustomEntry,
  newCustomSection,
  newEducation,
  newExperience,
  newLanguage,
  newLink,
  newProject,
  newSkillGroup,
  type SectionId,
  sectionOrder,
} from "@/domain/cv"
import { cn } from "@/lib/cn"
import { Button } from "@/ui/button"
import { Input, Select } from "@/ui/input"
import { Field } from "@/ui/label"

import {
  BulletsEditor,
  DateInput,
  Grid,
  ItemCard,
  RichTextarea,
  TagsInput,
} from "./fields"
import type { CvEditor } from "./use-cv-editor"

type Update = CvEditor["updateData"]
type SectionProps = { data: CvDocument; update: Update }

function moveInArray<T>(items: T[], index: number, delta: number) {
  const target = index + delta
  if (target < 0 || target >= items.length) return
  const [item] = items.splice(index, 1)
  items.splice(target, 0, item!)
}

export function ContentPanel({ editor }: { editor: CvEditor }) {
  const { data } = editor.doc
  const update = editor.updateData
  const order = sectionOrder(data)

  const moveSection = (key: SectionId, delta: number) =>
    update((draft) => {
      const next = sectionOrder(draft as CvDocument)
      moveInArray(next, next.indexOf(key), delta)
      draft.layout.order = next
    })

  const toggleSection = (key: SectionId) =>
    update((draft) => {
      const hidden = draft.layout.hidden
      const at = hidden.indexOf(key)
      if (at >= 0) hidden.splice(at, 1)
      else hidden.push(key)
    })

  return (
    <div className="flex flex-col gap-4">
      <BasicsCard data={data} update={update} />
      {order.map((key, index) => (
        <SectionCard
          key={key}
          sectionKey={key}
          data={data}
          update={update}
          isFirst={index === 0}
          isLast={index === order.length - 1}
          onMove={(delta) => moveSection(key, delta)}
          onToggle={() => toggleSection(key)}
        >
          <SectionBody sectionKey={key} data={data} update={update} />
        </SectionCard>
      ))}
      <AddButton
        label="Section"
        onClick={() =>
          update((draft) => {
            draft.custom.push(newCustomSection())
          })
        }
      />
    </div>
  )
}

function Panel({
  title,
  actions,
  muted,
  children,
}: {
  title: ReactNode
  actions?: ReactNode
  muted?: boolean
  children: ReactNode
}) {
  return (
    <section className={cn("rounded-xl border bg-card", muted && "opacity-60")}>
      <header className="flex items-center gap-2 border-b px-4 py-2">
        <div className="min-w-0 flex-1">{title}</div>
        {actions}
      </header>
      <div className="flex flex-col gap-3 p-4">{children}</div>
    </section>
  )
}

function SectionCard({
  sectionKey,
  data,
  update,
  isFirst,
  isLast,
  onMove,
  onToggle,
  children,
}: SectionProps & {
  sectionKey: SectionId
  isFirst: boolean
  isLast: boolean
  onMove: (delta: number) => void
  onToggle: () => void
  children: ReactNode
}) {
  const hidden = data.layout.hidden.includes(sectionKey)
  const builtin = isBuiltinSection(sectionKey)
  const customIndex = data.custom.findIndex((s) => s.id === sectionKey)
  const titleClass =
    "w-full bg-transparent text-sm font-semibold outline-none placeholder:text-foreground"

  const removeSection = () =>
    update((draft) => {
      draft.custom.splice(customIndex, 1)
      const { layout } = draft
      layout.order = layout.order.filter((id) => id !== sectionKey)
      layout.hidden = layout.hidden.filter((id) => id !== sectionKey)
    })

  return (
    <Panel
      muted={hidden}
      title={
        builtin ? (
          <input
            aria-label="Section title"
            className={titleClass}
            value={data.layout.titles[sectionKey] ?? ""}
            placeholder={CV_LABELS[data.locale].sections[sectionKey]}
            onChange={(event) =>
              update((draft) => {
                const value = event.target.value
                if (value) draft.layout.titles[sectionKey] = value
                else delete draft.layout.titles[sectionKey]
              })
            }
          />
        ) : (
          <input
            aria-label="Section title"
            className={cn(titleClass, "placeholder:text-muted-foreground")}
            value={data.custom[customIndex]?.title ?? ""}
            placeholder="Section title, e.g. Volunteering"
            onChange={(event) =>
              update((draft) => {
                draft.custom[customIndex]!.title = event.target.value
              })
            }
          />
        )
      }
      actions={
        <div className="flex">
          {!builtin && (
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Delete section"
              title="Delete section"
              onClick={() => {
                const section = data.custom[customIndex]
                const isEmpty =
                  !section?.text.trim() && !section?.entries.length
                if (
                  isEmpty ||
                  confirm(`Delete section "${section?.title || "Untitled"}"?`)
                ) {
                  removeSection()
                }
              }}
            >
              <Trash2Icon />
            </Button>
          )}
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={hidden ? "Show section" : "Hide section"}
            title={hidden ? "Hidden from the CV" : "Hide from the CV"}
            onClick={onToggle}
          >
            {hidden ? <EyeOffIcon /> : <EyeIcon />}
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            disabled={isFirst}
            aria-label="Move section up"
            onClick={() => onMove(-1)}
          >
            <ArrowUpIcon />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            disabled={isLast}
            aria-label="Move section down"
            onClick={() => onMove(1)}
          >
            <ArrowDownIcon />
          </Button>
        </div>
      }
    >
      {children}
    </Panel>
  )
}

function SectionBody({
  sectionKey,
  ...props
}: SectionProps & { sectionKey: SectionId }) {
  if (!isBuiltinSection(sectionKey)) {
    return <CustomSectionEditor sectionId={sectionKey} {...props} />
  }
  switch (sectionKey) {
    case "summary":
      return <SummaryEditor {...props} />
    case "experience":
      return <ExperienceEditor {...props} />
    case "projects":
      return <ProjectsEditor {...props} />
    case "education":
      return <EducationEditor {...props} />
    case "skills":
      return <SkillsEditor {...props} />
    case "languages":
      return <LanguagesEditor {...props} />
    case "certifications":
      return <CertificationsEditor {...props} />
  }
}

function AddButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <Button
      variant="outline"
      size="sm"
      className="self-start"
      onClick={onClick}
    >
      <PlusIcon /> {label}
    </Button>
  )
}

function BasicsCard({ data, update }: SectionProps) {
  const { basics } = data
  const set =
    (key: Exclude<keyof CvDocument["basics"], "links">) =>
    (event: { target: { value: string } }) =>
      update((draft) => {
        draft.basics[key] = event.target.value
      })
  return (
    <Panel
      title={<h2 className="text-sm font-semibold">Personal details</h2>}
      actions={
        <Select
          aria-label="CV language"
          title="Language of headings and dates in the CV"
          className="h-7 w-auto py-0 text-xs"
          value={data.locale}
          onChange={(event) =>
            update((draft) => {
              draft.locale = event.target.value as CvLocale
            })
          }
        >
          {CV_LOCALES.map((locale) => (
            <option key={locale} value={locale}>
              {LOCALE_NAMES[locale]}
            </option>
          ))}
        </Select>
      }
    >
      <Grid>
        <Field label="Full name">
          <Input
            value={basics.name}
            onChange={set("name")}
            placeholder="Jane Doe"
          />
        </Field>
        <Field label="Headline">
          <Input
            value={basics.headline}
            onChange={set("headline")}
            placeholder="Senior Backend Engineer"
          />
        </Field>
        <Field label="Email">
          <Input type="email" value={basics.email} onChange={set("email")} />
        </Field>
        <Field label="Phone">
          <Input type="tel" value={basics.phone} onChange={set("phone")} />
        </Field>
        <Field label="Location">
          <Input
            value={basics.location}
            onChange={set("location")}
            placeholder="City, Country"
          />
        </Field>
        <Field label="Website">
          <Input
            value={basics.website}
            onChange={set("website")}
            placeholder="example.com"
          />
        </Field>
      </Grid>
      <div className="flex flex-col gap-2">
        <span className="text-xs font-medium text-muted-foreground">Links</span>
        {basics.links.map((link, index) => (
          <div key={link.id} className="flex gap-2">
            <Input
              className="w-32 shrink-0"
              value={link.label}
              placeholder="LinkedIn"
              onChange={(event) =>
                update((draft) => {
                  draft.basics.links[index]!.label = event.target.value
                })
              }
            />
            <Input
              value={link.url}
              placeholder="linkedin.com/in/…"
              onChange={(event) =>
                update((draft) => {
                  draft.basics.links[index]!.url = event.target.value
                })
              }
            />
            <Button
              variant="ghost"
              size="icon"
              aria-label="Remove link"
              onClick={() =>
                update((draft) => {
                  draft.basics.links.splice(index, 1)
                })
              }
            >
              <Trash2Icon />
            </Button>
          </div>
        ))}
        <AddButton
          label="Link"
          onClick={() =>
            update((draft) => {
              draft.basics.links.push(newLink())
            })
          }
        />
      </div>
    </Panel>
  )
}

function SummaryEditor({ data, update }: SectionProps) {
  return (
    <Field
      label="2–4 sentences: who you are, what you're best at, proof"
      hint="**bold** or ⌘B for emphasis. Blank line = new paragraph."
    >
      <RichTextarea
        rows={4}
        value={data.summary}
        onChange={(value) =>
          update((draft) => {
            draft.summary = value
          })
        }
      />
    </Field>
  )
}

/** Shared add/move/remove wiring for list sections */
function useList<
  K extends
    | "experience"
    | "projects"
    | "education"
    | "skills"
    | "languages"
    | "certifications",
>(key: K, update: Update) {
  type Item = Draft<CvDocument>[K][number]
  return {
    edit: (index: number, recipe: (item: Item) => void) =>
      update((draft) => {
        recipe(draft[key][index] as Item)
      }),
    move: (index: number, delta: number) =>
      update((draft) => {
        moveInArray(draft[key] as Item[], index, delta)
      }),
    remove: (index: number) =>
      update((draft) => {
        draft[key].splice(index, 1)
      }),
    add: (item: CvDocument[K][number], atStart = false) =>
      update((draft) => {
        const list = draft[key] as Item[]
        if (atStart) list.unshift(item as Item)
        else list.push(item as Item)
      }),
  }
}

function PeriodFields({
  start,
  end,
  onStart,
  onEnd,
  allowPresent = true,
  locale,
}: {
  start: string
  end: string | null
  onStart: (value: string) => void
  onEnd: (value: string | null) => void
  allowPresent?: boolean
  locale: CvLocale
}) {
  return (
    <Grid className="grid-cols-2 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
      <Field label="Start">
        <DateInput value={start} onChange={onStart} />
      </Field>
      <Field label="End">
        {end === null ? (
          <Input value={CV_LABELS[locale].present} disabled />
        ) : (
          <DateInput value={end} onChange={onEnd} />
        )}
      </Field>
      {allowPresent && (
        <label className="col-span-2 flex h-9 items-center gap-2 text-sm sm:col-span-1">
          <input
            type="checkbox"
            className="size-4"
            checked={end === null}
            onChange={(event) => onEnd(event.target.checked ? null : "")}
          />
          Current
        </label>
      )}
    </Grid>
  )
}

function ExperienceEditor({ data, update }: SectionProps) {
  const list = useList("experience", update)
  return (
    <>
      {data.experience.map((item, index) => (
        <ItemCard
          key={item.id}
          title={[item.role, item.company].filter(Boolean).join(" · ")}
          subtitle={formatPeriod(item.start, item.end, data.locale)}
          index={index}
          count={data.experience.length}
          defaultOpen={!item.company && !item.role}
          onMove={(delta) => list.move(index, delta)}
          onRemove={() => list.remove(index)}
        >
          <Grid>
            <Field label="Role">
              <Input
                value={item.role}
                onChange={(e) =>
                  list.edit(index, (d) => void (d.role = e.target.value))
                }
              />
            </Field>
            <Field label="Company">
              <Input
                value={item.company}
                onChange={(e) =>
                  list.edit(index, (d) => void (d.company = e.target.value))
                }
              />
            </Field>
          </Grid>
          <PeriodFields
            start={item.start}
            end={item.end}
            locale={data.locale}
            onStart={(v) => list.edit(index, (d) => void (d.start = v))}
            onEnd={(v) => list.edit(index, (d) => void (d.end = v))}
          />
          <Field label="Location">
            <Input
              value={item.location}
              placeholder="City · Remote"
              onChange={(e) =>
                list.edit(index, (d) => void (d.location = e.target.value))
              }
            />
          </Field>
          <Field label="Description (optional)">
            <RichTextarea
              rows={2}
              value={item.description}
              placeholder="One line about the company or the team"
              onChange={(v) =>
                list.edit(index, (d) => void (d.description = v))
              }
            />
          </Field>
          <Field
            label="Bullets"
            hint="Enter: new bullet · Backspace on empty: remove · ⌥↑↓: move · ⌘B: bold"
          >
            <BulletsEditor
              bullets={item.bullets}
              onChange={(bullets) =>
                list.edit(index, (d) => void (d.bullets = bullets))
              }
            />
          </Field>
          <Field label="Stack" hint="Comma-separated">
            <TagsInput
              value={item.stack}
              onChange={(stack) =>
                list.edit(index, (d) => void (d.stack = stack))
              }
            />
          </Field>
        </ItemCard>
      ))}
      <AddButton
        label="Position"
        onClick={() => list.add(newExperience(), true)}
      />
    </>
  )
}

function ProjectsEditor({ data, update }: SectionProps) {
  const list = useList("projects", update)
  return (
    <>
      {data.projects.map((item, index) => (
        <ItemCard
          key={item.id}
          title={item.name}
          subtitle={item.url}
          index={index}
          count={data.projects.length}
          defaultOpen={!item.name}
          onMove={(delta) => list.move(index, delta)}
          onRemove={() => list.remove(index)}
        >
          <Grid>
            <Field label="Name">
              <Input
                value={item.name}
                onChange={(e) =>
                  list.edit(index, (d) => void (d.name = e.target.value))
                }
              />
            </Field>
            <Field label="URL">
              <Input
                value={item.url}
                onChange={(e) =>
                  list.edit(index, (d) => void (d.url = e.target.value))
                }
              />
            </Field>
          </Grid>
          <Field label="Description">
            <RichTextarea
              rows={2}
              value={item.description}
              onChange={(v) =>
                list.edit(index, (d) => void (d.description = v))
              }
            />
          </Field>
          <Field label="Bullets">
            <BulletsEditor
              bullets={item.bullets}
              onChange={(bullets) =>
                list.edit(index, (d) => void (d.bullets = bullets))
              }
            />
          </Field>
          <Field label="Stack" hint="Comma-separated">
            <TagsInput
              value={item.stack}
              onChange={(stack) =>
                list.edit(index, (d) => void (d.stack = stack))
              }
            />
          </Field>
        </ItemCard>
      ))}
      <AddButton label="Project" onClick={() => list.add(newProject())} />
    </>
  )
}

function EducationEditor({ data, update }: SectionProps) {
  const list = useList("education", update)
  return (
    <>
      {data.education.map((item, index) => (
        <ItemCard
          key={item.id}
          title={item.institution}
          subtitle={[item.degree, item.field].filter(Boolean).join(", ")}
          index={index}
          count={data.education.length}
          defaultOpen={!item.institution}
          onMove={(delta) => list.move(index, delta)}
          onRemove={() => list.remove(index)}
        >
          <Field label="Institution">
            <Input
              value={item.institution}
              onChange={(e) =>
                list.edit(index, (d) => void (d.institution = e.target.value))
              }
            />
          </Field>
          <Grid>
            <Field label="Degree">
              <Input
                value={item.degree}
                placeholder="BSc"
                onChange={(e) =>
                  list.edit(index, (d) => void (d.degree = e.target.value))
                }
              />
            </Field>
            <Field label="Field of study">
              <Input
                value={item.field}
                onChange={(e) =>
                  list.edit(index, (d) => void (d.field = e.target.value))
                }
              />
            </Field>
          </Grid>
          <PeriodFields
            start={item.start}
            end={item.end}
            locale={data.locale}
            onStart={(v) => list.edit(index, (d) => void (d.start = v))}
            onEnd={(v) => list.edit(index, (d) => void (d.end = v))}
          />
          <Field label="Location">
            <Input
              value={item.location}
              onChange={(e) =>
                list.edit(index, (d) => void (d.location = e.target.value))
              }
            />
          </Field>
          <Field label="Details (optional)">
            <RichTextarea
              rows={2}
              value={item.details}
              placeholder="Thesis, GPA, honours"
              onChange={(v) => list.edit(index, (d) => void (d.details = v))}
            />
          </Field>
        </ItemCard>
      ))}
      <AddButton label="Education" onClick={() => list.add(newEducation())} />
    </>
  )
}

function SkillsEditor({ data, update }: SectionProps) {
  const list = useList("skills", update)
  return (
    <>
      {data.skills.map((group, index) => (
        <div key={group.id} className="flex items-start gap-2">
          <Input
            className="w-36 shrink-0"
            value={group.name}
            placeholder="Group"
            onChange={(e) =>
              list.edit(index, (d) => void (d.name = e.target.value))
            }
          />
          <TagsInput
            value={group.items}
            placeholder="TypeScript, Go, PostgreSQL"
            onChange={(items) =>
              list.edit(index, (d) => void (d.items = items))
            }
          />
          <div className="flex shrink-0">
            <Button
              variant="ghost"
              size="icon"
              disabled={index === 0}
              aria-label="Move up"
              onClick={() => list.move(index, -1)}
            >
              <ArrowUpIcon />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Remove group"
              onClick={() => list.remove(index)}
            >
              <Trash2Icon />
            </Button>
          </div>
        </div>
      ))}
      <AddButton
        label="Skill group"
        onClick={() => list.add(newSkillGroup())}
      />
    </>
  )
}

function LanguagesEditor({ data, update }: SectionProps) {
  const list = useList("languages", update)
  return (
    <>
      {data.languages.map((item, index) => (
        <div key={item.id} className="flex gap-2">
          <Input
            value={item.language}
            placeholder="English"
            onChange={(e) =>
              list.edit(index, (d) => void (d.language = e.target.value))
            }
          />
          <Input
            value={item.level}
            placeholder="C1 / Native"
            onChange={(e) =>
              list.edit(index, (d) => void (d.level = e.target.value))
            }
          />
          <Button
            variant="ghost"
            size="icon"
            className="shrink-0"
            aria-label="Remove language"
            onClick={() => list.remove(index)}
          >
            <Trash2Icon />
          </Button>
        </div>
      ))}
      <AddButton label="Language" onClick={() => list.add(newLanguage())} />
    </>
  )
}

function CertificationsEditor({ data, update }: SectionProps) {
  const list = useList("certifications", update)
  return (
    <>
      {data.certifications.map((item, index) => (
        <ItemCard
          key={item.id}
          title={item.name}
          subtitle={item.issuer}
          index={index}
          count={data.certifications.length}
          defaultOpen={!item.name}
          onMove={(delta) => list.move(index, delta)}
          onRemove={() => list.remove(index)}
        >
          <Grid>
            <Field label="Name">
              <Input
                value={item.name}
                onChange={(e) =>
                  list.edit(index, (d) => void (d.name = e.target.value))
                }
              />
            </Field>
            <Field label="Issuer">
              <Input
                value={item.issuer}
                onChange={(e) =>
                  list.edit(index, (d) => void (d.issuer = e.target.value))
                }
              />
            </Field>
            <Field label="Date">
              <DateInput
                value={item.date}
                onChange={(v) => list.edit(index, (d) => void (d.date = v))}
              />
            </Field>
            <Field label="URL">
              <Input
                value={item.url}
                onChange={(e) =>
                  list.edit(index, (d) => void (d.url = e.target.value))
                }
              />
            </Field>
          </Grid>
        </ItemCard>
      ))}
      <AddButton
        label="Certification"
        onClick={() => list.add(newCertification())}
      />
    </>
  )
}

function CustomSectionEditor({
  sectionId,
  data,
  update,
}: SectionProps & { sectionId: SectionId }) {
  const sectionIndex = data.custom.findIndex((s) => s.id === sectionId)
  const section = data.custom[sectionIndex]
  if (!section) return null

  type Section = Draft<CvDocument>["custom"][number]
  const edit = (recipe: (draft: Section) => void) =>
    update((draft) => {
      recipe(draft.custom[sectionIndex]!)
    })
  const editEntry = (
    index: number,
    recipe: (entry: Section["entries"][number]) => void,
  ) => edit((d) => recipe(d.entries[index]!))

  return (
    <>
      <Field
        label="Text (optional)"
        hint="**bold** or ⌘B for emphasis. Blank line = new paragraph."
      >
        <RichTextarea
          rows={2}
          value={section.text}
          onChange={(value) => edit((d) => void (d.text = value))}
        />
      </Field>
      {section.entries.map((item, index) => (
        <ItemCard
          key={item.id}
          title={[item.title, item.subtitle].filter(Boolean).join(" · ")}
          subtitle={formatPeriod(item.start, item.end, data.locale)}
          index={index}
          count={section.entries.length}
          defaultOpen={!item.title && !item.subtitle}
          onMove={(delta) => edit((d) => moveInArray(d.entries, index, delta))}
          onRemove={() => edit((d) => void d.entries.splice(index, 1))}
        >
          <Grid>
            <Field label="Title">
              <Input
                value={item.title}
                placeholder="e.g. Mentor"
                onChange={(e) =>
                  editEntry(index, (d) => void (d.title = e.target.value))
                }
              />
            </Field>
            <Field label="Subtitle">
              <Input
                value={item.subtitle}
                placeholder="e.g. Code for Poland"
                onChange={(e) =>
                  editEntry(index, (d) => void (d.subtitle = e.target.value))
                }
              />
            </Field>
          </Grid>
          <PeriodFields
            start={item.start}
            end={item.end}
            locale={data.locale}
            onStart={(v) => editEntry(index, (d) => void (d.start = v))}
            onEnd={(v) => editEntry(index, (d) => void (d.end = v))}
          />
          <Field label="Location">
            <Input
              value={item.location}
              onChange={(e) =>
                editEntry(index, (d) => void (d.location = e.target.value))
              }
            />
          </Field>
          <Field label="Description (optional)">
            <RichTextarea
              rows={2}
              value={item.description}
              onChange={(v) =>
                editEntry(index, (d) => void (d.description = v))
              }
            />
          </Field>
          <Field
            label="Bullets"
            hint="Enter: new bullet · Backspace on empty: remove · ⌥↑↓: move · ⌘B: bold"
          >
            <BulletsEditor
              bullets={item.bullets}
              onChange={(bullets) =>
                editEntry(index, (d) => void (d.bullets = bullets))
              }
            />
          </Field>
        </ItemCard>
      ))}
      <AddButton
        label="Entry"
        onClick={() => edit((d) => void d.entries.push(newCustomEntry()))}
      />
    </>
  )
}
