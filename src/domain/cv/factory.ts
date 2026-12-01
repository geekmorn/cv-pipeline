import { nanoid } from "nanoid"

import {
  type CvBullet,
  type CvCertification,
  type CvCustomEntry,
  type CvCustomSection,
  type CvDocument,
  cvDocumentSchema,
  type CvEducation,
  type CvExperience,
  type CvLanguage,
  type CvLink,
  type CvProject,
  type CvSkillGroup,
} from "./schema"

export const newId = () => nanoid(10)

export function emptyCv(name = ""): CvDocument {
  return cvDocumentSchema.parse({ basics: { name } })
}

export const newLink = (): CvLink => ({ id: newId(), label: "", url: "" })
export const newBullet = (text = ""): CvBullet => ({ id: newId(), text })

export const newExperience = (): CvExperience => ({
  id: newId(),
  company: "",
  role: "",
  location: "",
  start: "",
  end: null,
  description: "",
  bullets: [newBullet()],
  stack: [],
})

export const newEducation = (): CvEducation => ({
  id: newId(),
  institution: "",
  degree: "",
  field: "",
  location: "",
  start: "",
  end: "",
  details: "",
})

export const newSkillGroup = (): CvSkillGroup => ({
  id: newId(),
  name: "",
  items: [],
})

export const newProject = (): CvProject => ({
  id: newId(),
  name: "",
  url: "",
  description: "",
  bullets: [],
  stack: [],
})

export const newLanguage = (): CvLanguage => ({
  id: newId(),
  language: "",
  level: "",
})

export const newCertification = (): CvCertification => ({
  id: newId(),
  name: "",
  issuer: "",
  date: "",
  url: "",
})

export const newCustomSection = (title = ""): CvCustomSection => ({
  id: `custom-${newId()}`,
  title,
  text: "",
  entries: [],
})

export const newCustomEntry = (): CvCustomEntry => ({
  id: newId(),
  title: "",
  subtitle: "",
  location: "",
  start: "",
  end: "",
  description: "",
  bullets: [],
})

/** A filled-in example, used for "start from example" and template previews */
export function sampleCv(): CvDocument {
  return cvDocumentSchema.parse({
    basics: {
      name: "Alex Example",
      headline: "Senior Backend Engineer",
      email: "alex@example.com",
      phone: "+48 600 000 000",
      location: "Warsaw, Poland",
      website: "alex.example.dev",
      links: [
        { id: newId(), label: "LinkedIn", url: "linkedin.com/in/alex-example" },
        { id: newId(), label: "GitHub", url: "github.com/alex-example" },
      ],
    },
    summary:
      "Backend engineer with 7 years building **Node.js** and **TypeScript** services for payments and logistics. Scaled an order platform to **5k RPS** and led a team of 3 through a monolith split.",
    experience: [
      {
        id: newId(),
        company: "Acme Logistics",
        role: "Senior Backend Engineer",
        location: "Remote",
        start: "2022-02",
        end: null,
        bullets: [
          newBullet(
            "Designed **Node.js** order services handling **5k RPS** at peak with p99 latency under 120 ms.",
          ),
          newBullet(
            "Led a team of 3 splitting a legacy monolith into event-driven services, with zero downtime.",
          ),
          newBullet(
            "Cut cloud costs by **35%** by right-sizing workloads and moving batch jobs to spot capacity.",
          ),
        ],
        stack: ["Node.js", "TypeScript", "NestJS", "PostgreSQL", "Kafka"],
      },
      {
        id: newId(),
        company: "PayBridge",
        role: "Backend Engineer",
        location: "Warsaw",
        start: "2019-01",
        end: "2022-01",
        bullets: [
          newBullet(
            "Built a payment gateway integrating **40+** acquirers with idempotent retries and reconciliation.",
          ),
          newBullet(
            "Shipped rule-based fraud checks that reduced chargebacks by **20%**.",
          ),
        ],
        stack: ["Node.js", "MongoDB", "Redis", "RabbitMQ"],
      },
    ],
    projects: [
      {
        id: newId(),
        name: "queue-inspector",
        url: "github.com/alex-example/queue-inspector",
        description:
          "Open-source CLI to inspect and replay RabbitMQ dead-letter queues. 600+ GitHub stars.",
        stack: ["Go"],
      },
    ],
    education: [
      {
        id: newId(),
        institution: "Example University",
        degree: "BSc",
        field: "Computer Science",
        location: "Example City",
        start: "2014",
        end: "2018",
      },
    ],
    skills: [
      {
        id: newId(),
        name: "Languages",
        items: ["TypeScript", "JavaScript", "Go", "SQL"],
      },
      {
        id: newId(),
        name: "Platforms",
        items: ["PostgreSQL", "Redis", "Kafka", "AWS", "Docker", "Kubernetes"],
      },
    ],
    languages: [
      { id: newId(), language: "English", level: "C1" },
      { id: newId(), language: "Polish", level: "Native" },
    ],
  })
}
