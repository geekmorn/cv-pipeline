import {
  CV_LABELS,
  type CvDocument,
  findCustomSection,
  formatPartialDate,
  formatPeriod,
  isSectionEmpty,
  sectionTitle,
  visibleSections,
  withProtocol,
} from "@/domain/cv"

/** GitHub-flavored Markdown; `**bold**` markers pass through unchanged */
export function toMarkdown(cv: CvDocument): string {
  const { basics, locale } = cv
  const stack = (items: string[]) =>
    items.length ? `${CV_LABELS[locale].stack}: ${items.join(", ")}` : ""
  const out: string[] = []
  out.push(`# ${basics.name || "Untitled"}`)
  if (basics.headline) out.push(`**${basics.headline}**`)
  const contacts = [
    basics.email,
    basics.phone,
    basics.location,
    basics.website,
    ...basics.links.map((link) =>
      link.label ? `[${link.label}](${withProtocol(link.url)})` : link.url,
    ),
  ].filter(Boolean)
  if (contacts.length) out.push(contacts.join(" · "))

  for (const key of visibleSections(cv)) {
    if (isSectionEmpty(cv, key)) continue
    const title = sectionTitle(cv, key)
    if (title) out.push(`## ${title}`)
    switch (key) {
      case "summary":
        out.push(cv.summary.trim())
        break
      case "experience":
        for (const item of cv.experience) {
          out.push(
            `### ${[item.role, item.company].filter(Boolean).join(" — ")}`,
          )
          out.push(
            `_${[formatPeriod(item.start, item.end, locale), item.location].filter(Boolean).join(" · ")}_`,
          )
          if (item.description) out.push(item.description)
          if (item.bullets.length) out.push(bullets(item.bullets))
          out.push(stack(item.stack))
        }
        break
      case "projects":
        for (const item of cv.projects) {
          out.push(
            `### ${item.url ? `[${item.name}](${withProtocol(item.url)})` : item.name}`,
          )
          if (item.description) out.push(item.description)
          if (item.bullets.length) out.push(bullets(item.bullets))
          out.push(stack(item.stack))
        }
        break
      case "education":
        for (const item of cv.education) {
          out.push(`### ${item.institution}`)
          out.push(
            [
              [item.degree, item.field].filter(Boolean).join(", "),
              formatPeriod(item.start, item.end, locale),
            ]
              .filter(Boolean)
              .join(" · "),
          )
          if (item.details) out.push(item.details)
        }
        break
      case "skills":
        out.push(
          cv.skills
            .map((group) =>
              group.name
                ? `- **${group.name}:** ${group.items.join(", ")}`
                : `- ${group.items.join(", ")}`,
            )
            .join("\n"),
        )
        break
      case "languages":
        out.push(
          cv.languages
            .map((item) =>
              item.level
                ? `- ${item.language} — ${item.level}`
                : `- ${item.language}`,
            )
            .join("\n"),
        )
        break
      case "certifications":
        out.push(
          cv.certifications
            .map(
              (item) =>
                `- ${[item.name, item.issuer, formatPartialDate(item.date, locale)].filter(Boolean).join(" · ")}`,
            )
            .join("\n"),
        )
        break
      default: {
        const section = findCustomSection(cv, key)
        if (!section) break
        out.push(section.text.trim())
        for (const item of section.entries) {
          const heading = [item.title, item.subtitle].filter(Boolean)
          if (heading.length) out.push(`### ${heading.join(" — ")}`)
          const meta = [
            formatPeriod(item.start, item.end, locale),
            item.location,
          ].filter(Boolean)
          if (meta.length) out.push(`_${meta.join(" · ")}_`)
          if (item.description) out.push(item.description)
          if (item.bullets.length) out.push(bullets(item.bullets))
        }
      }
    }
  }
  return `${out.filter(Boolean).join("\n\n")}\n`
}

function bullets(items: { text: string }[]): string {
  return items
    .filter((item) => item.text.trim())
    .map((item) => `- ${item.text.trim()}`)
    .join("\n")
}
