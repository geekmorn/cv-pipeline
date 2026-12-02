import type { ReactNode } from "react"

import {
  type CvCustomSection,
  type CvDesign,
  type CvDocument,
  displayUrl,
  findCustomSection,
  formatPartialDate,
  formatPeriod,
  isBuiltinSection,
  isSectionEmpty,
  type SectionId,
  type SectionKey,
  sectionTitle,
  withProtocol,
} from "@/domain/cv"

import { RichText } from "./rich-text"

/**
 * Semantic markup shared by every template; each template styles the same
 * classes differently (src/styles/cv.css). Plain text in reading order keeps
 * PDFs ATS-friendly.
 */

type SectionProps = { cv: CvDocument; design: CvDesign }

export function Link({
  href,
  children,
}: {
  href: string
  children: ReactNode
}) {
  return <a href={withProtocol(href)}>{children}</a>
}

/** Two rows: personal details, then links. Wrapping inside a row is rare */
export function contactRows(cv: CvDocument): ReactNode[][] {
  const { basics } = cv
  const details = [
    basics.email && <Link href={basics.email}>{basics.email}</Link>,
    basics.phone && (
      <a href={`tel:${basics.phone.replace(/\s/g, "")}`}>{basics.phone}</a>
    ),
    basics.location && <span>{basics.location}</span>,
  ].filter(Boolean)
  const links = [
    basics.website && (
      <Link href={basics.website}>{displayUrl(basics.website)}</Link>
    ),
    ...basics.links
      .filter((link) => link.url)
      .map((link) => (
        <Link key={link.id} href={link.url}>
          {displayUrl(link.url)}
        </Link>
      )),
  ].filter(Boolean)
  return [details, links].filter((row) => row.length > 0)
}

export function Contacts({ cv }: { cv: CvDocument }) {
  return (
    <div className="cv-contacts">
      {contactRows(cv).map((row, rowIndex) => (
        <p key={rowIndex} className="cv-contacts__row">
          {row.map((item, index) => (
            <span key={index} className="cv-contacts__item">
              {index > 0 && (
                <span className="cv-contacts__sep" aria-hidden>
                  ·
                </span>
              )}
              {item}
            </span>
          ))}
        </p>
      ))}
    </div>
  )
}

function Section({
  cv,
  id,
  children,
}: {
  cv: CvDocument
  id: SectionId
  children: ReactNode
}) {
  const title = sectionTitle(cv, id)
  const modifier = isBuiltinSection(id) ? id : "custom"
  return (
    <section className={`cv-section cv-section--${modifier}`}>
      {title && <h2 className="cv-section__title">{title}</h2>}
      <div className="cv-section__body">{children}</div>
    </section>
  )
}

function Bullets({ items }: { items: { id: string; text: string }[] }) {
  const filled = items.filter((item) => item.text.trim())
  if (!filled.length) return null
  return (
    <ul className="cv-bullets">
      {filled.map((item) => (
        <li key={item.id}>
          <RichText text={item.text} />
        </li>
      ))}
    </ul>
  )
}

function Stack({ items, show }: { items: string[]; show: boolean }) {
  if (!show || !items.length) return null
  return <p className="cv-stack">{items.join(" · ")}</p>
}

function EntryHead({
  title,
  subtitle,
  meta,
  submeta,
}: {
  title: ReactNode
  subtitle?: ReactNode
  meta?: ReactNode
  submeta?: ReactNode
}) {
  return (
    <div className="cv-entry__head">
      <div className="cv-entry__main">
        <h3 className="cv-entry__title">{title}</h3>
        {subtitle && <p className="cv-entry__subtitle">{subtitle}</p>}
      </div>
      {(meta || submeta) && (
        <div className="cv-entry__aside">
          {meta && <p className="cv-entry__meta">{meta}</p>}
          {submeta && <p className="cv-entry__submeta">{submeta}</p>}
        </div>
      )}
    </div>
  )
}

function Summary({ cv }: SectionProps) {
  return (
    <Section cv={cv} id="summary">
      <Paragraphs text={cv.summary} className="cv-summary" />
    </Section>
  )
}

function Experience({ cv, design }: SectionProps) {
  return (
    <Section cv={cv} id="experience">
      {cv.experience.map((item) => (
        <article key={item.id} className="cv-entry">
          <EntryHead
            title={item.company || item.role}
            subtitle={item.company ? item.role : undefined}
            meta={formatPeriod(item.start, item.end, cv.locale)}
            submeta={item.location}
          />
          {item.description && (
            <p className="cv-entry__text">
              <RichText text={item.description} />
            </p>
          )}
          <Bullets items={item.bullets} />
          <Stack items={item.stack} show={design.showStack} />
        </article>
      ))}
    </Section>
  )
}

function Projects({ cv, design }: SectionProps) {
  return (
    <Section cv={cv} id="projects">
      {cv.projects.map((item) => (
        <article key={item.id} className="cv-entry">
          <EntryHead
            title={item.name}
            meta={
              item.url ? (
                <Link href={item.url}>{displayUrl(item.url)}</Link>
              ) : undefined
            }
          />
          {item.description && (
            <p className="cv-entry__text">
              <RichText text={item.description} />
            </p>
          )}
          <Bullets items={item.bullets} />
          <Stack items={item.stack} show={design.showStack} />
        </article>
      ))}
    </Section>
  )
}

function Education({ cv }: SectionProps) {
  return (
    <Section cv={cv} id="education">
      {cv.education.map((item) => (
        <article key={item.id} className="cv-entry">
          <EntryHead
            title={item.institution}
            subtitle={[item.degree, item.field].filter(Boolean).join(", ")}
            meta={formatPeriod(item.start, item.end, cv.locale)}
            submeta={item.location}
          />
          {item.details && (
            <p className="cv-entry__text">
              <RichText text={item.details} />
            </p>
          )}
        </article>
      ))}
    </Section>
  )
}

function Skills({ cv }: SectionProps) {
  return (
    <Section cv={cv} id="skills">
      <dl className="cv-skills">
        {cv.skills.map((group) => (
          <div key={group.id} className="cv-skills__group">
            {group.name && <dt>{group.name}</dt>}
            <dd>
              {group.items.map((item, index) => (
                <span key={index} className="cv-skills__item">
                  {index > 0 && <span className="cv-skills__sep">, </span>}
                  {item}
                </span>
              ))}
            </dd>
          </div>
        ))}
      </dl>
    </Section>
  )
}

function Languages({ cv }: SectionProps) {
  return (
    <Section cv={cv} id="languages">
      <ul className="cv-list">
        {cv.languages.map((item) => (
          <li key={item.id}>
            <span className="cv-list__name">{item.language}</span>
            {item.level && (
              <span className="cv-list__detail">{item.level}</span>
            )}
          </li>
        ))}
      </ul>
    </Section>
  )
}

function Certifications({ cv }: SectionProps) {
  return (
    <Section cv={cv} id="certifications">
      <ul className="cv-list">
        {cv.certifications.map((item) => (
          <li key={item.id}>
            <span className="cv-list__name">
              {item.url ? <Link href={item.url}>{item.name}</Link> : item.name}
            </span>
            <span className="cv-list__detail">
              {[item.issuer, formatPartialDate(item.date, cv.locale)]
                .filter(Boolean)
                .join(" · ")}
            </span>
          </li>
        ))}
      </ul>
    </Section>
  )
}

function Paragraphs({ text, className }: { text: string; className: string }) {
  return text
    .split(/\n{2,}/)
    .filter((p) => p.trim())
    .map((paragraph, index) => (
      <p key={index} className={className}>
        <RichText text={paragraph.trim()} />
      </p>
    ))
}

function CustomSection({
  cv,
  section,
}: {
  cv: CvDocument
  section: CvCustomSection
}) {
  return (
    <Section cv={cv} id={section.id}>
      <Paragraphs text={section.text} className="cv-summary" />
      {section.entries.map((item) => (
        <article key={item.id} className="cv-entry">
          <EntryHead
            title={item.title}
            subtitle={item.subtitle}
            meta={formatPeriod(item.start, item.end, cv.locale)}
            submeta={item.location}
          />
          {item.description && (
            <p className="cv-entry__text">
              <RichText text={item.description} />
            </p>
          )}
          <Bullets items={item.bullets} />
        </article>
      ))}
    </Section>
  )
}

const SECTION_COMPONENTS: Record<
  SectionKey,
  (props: SectionProps) => ReactNode
> = {
  summary: Summary,
  experience: Experience,
  projects: Projects,
  education: Education,
  skills: Skills,
  languages: Languages,
  certifications: Certifications,
}

export function Sections({
  cv,
  design,
  keys,
}: SectionProps & { keys: SectionId[] }) {
  return keys
    .filter((key) => !isSectionEmpty(cv, key))
    .map((key) => {
      if (!isBuiltinSection(key)) {
        const section = findCustomSection(cv, key)
        return section && <CustomSection key={key} cv={cv} section={section} />
      }
      const Component = SECTION_COMPONENTS[key]
      return <Component key={key} cv={cv} design={design} />
    })
}
