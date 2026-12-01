import type { CSSProperties, ReactNode } from "react"

import {
  CV_LABELS,
  type CvDesign,
  type CvDocument,
  type SectionId,
  type TemplateId,
  visibleSections,
} from "@/domain/cv"
import { CV_FONTS } from "@/lib/fonts"

import { Contacts, Sections } from "./sections"

export type TemplateProps = { cv: CvDocument; design: CvDesign }

function Header({ cv, centered }: { cv: CvDocument; centered?: boolean }) {
  return (
    <header className="cv-header" data-centered={centered || undefined}>
      <h1 className="cv-name">
        {cv.basics.name || CV_LABELS[cv.locale].namePlaceholder}
      </h1>
      {cv.basics.headline && (
        <p className="cv-headline">{cv.basics.headline}</p>
      )}
      <Contacts cv={cv} />
    </header>
  )
}

/** Single column, centered header: the safest choice for ATS */
function Classic({ cv, design }: TemplateProps) {
  return (
    <>
      <Header cv={cv} centered />
      <Sections cv={cv} design={design} keys={visibleSections(cv)} />
    </>
  )
}

/** Custom sections stay in the main column */
const SIDE_SECTIONS = new Set<SectionId>([
  "skills",
  "languages",
  "certifications",
  "education",
])

/** Accent header + main column and a narrow side column */
function Modern({ cv, design }: TemplateProps) {
  const keys = visibleSections(cv)
  return (
    <>
      <Header cv={cv} />
      <div className="cv-columns">
        <div className="cv-columns__main">
          <Sections
            cv={cv}
            design={design}
            keys={keys.filter((k) => !SIDE_SECTIONS.has(k))}
          />
        </div>
        <aside className="cv-columns__side">
          <Sections
            cv={cv}
            design={design}
            keys={keys.filter((k) => SIDE_SECTIONS.has(k))}
          />
        </aside>
      </div>
    </>
  )
}

/** Dense: headings in a left gutter, built to fit one page */
function Compact({ cv, design }: TemplateProps) {
  return (
    <>
      <Header cv={cv} />
      <Sections cv={cv} design={design} keys={visibleSections(cv)} />
    </>
  )
}

/** Monochrome, centered: letter-spaced name, double rule, centered headings */
function Executive({ cv, design }: TemplateProps) {
  return (
    <>
      <Header cv={cv} centered />
      <Sections cv={cv} design={design} keys={visibleSections(cv)} />
    </>
  )
}

/** Name left, contacts right; headings on a tinted band */
function Corporate({ cv, design }: TemplateProps) {
  return (
    <>
      <Header cv={cv} />
      <Sections cv={cv} design={design} keys={visibleSections(cv)} />
    </>
  )
}

/** Dates in their own left column; content aligned in the second column */
function Chronicle({ cv, design }: TemplateProps) {
  return (
    <>
      <Header cv={cv} />
      <Sections cv={cv} design={design} keys={visibleSections(cv)} />
    </>
  )
}

export const TEMPLATES: Record<
  TemplateId,
  {
    name: string
    description: string
    render: (props: TemplateProps) => ReactNode
  }
> = {
  classic: {
    name: "Classic",
    description: "One column, centered header. Safest for ATS parsers.",
    render: Classic,
  },
  modern: {
    name: "Modern",
    description: "Accent color, main column plus a side column for skills.",
    render: Modern,
  },
  compact: {
    name: "Compact",
    description: "Dense layout with headings in a gutter. Fits more on a page.",
    render: Compact,
  },
  executive: {
    name: "Executive",
    description: "Monochrome and centered, with fine rules. For senior roles.",
    render: Executive,
  },
  corporate: {
    name: "Corporate",
    description: "Contacts on the right, headings on a tinted band.",
    render: Corporate,
  },
  chronicle: {
    name: "Chronicle",
    description: "Dates in a left column, so the timeline reads at a glance.",
    render: Chronicle,
  },
}

/**
 * The paper: design settings become CSS variables, the template fills it.
 * Used by the editor preview and by /print (PDF), so both look the same.
 */
export function CvRender({
  cv,
  design,
  paged,
  style: extraStyle,
}: TemplateProps & {
  /** Lay the paper out as page-sized columns (editor preview) */
  paged?: boolean
  style?: CSSProperties
}) {
  // Rendered as an element, never called: each template has its own hooks/memo cache
  const Template = TEMPLATES[design.template].render
  const style = {
    "--cv-accent": design.accent,
    "--cv-font": CV_FONTS[design.font].css,
    "--cv-font-size": `${design.fontSize}pt`,
    "--cv-spacing": design.spacing,
    ...extraStyle,
  } as CSSProperties
  return (
    <div
      className={`cv-paper cv-${design.template}`}
      lang={cv.locale}
      data-paper={design.paper}
      data-paged={paged || undefined}
      style={style}
    >
      <Template cv={cv} design={design} />
    </div>
  )
}
