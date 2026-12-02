<p align="center">
  <img alt="CV-Pipeline" src="https://shieldcn.dev/header/graph.svg?title=CV-Pipeline&subtitle=Build%2C+import+and+tailor&logo=readdotcv&mode=dark" />
</p>

<p align="center">
  <a href="https://nextjs.org"><img alt="Next.js 16" src="https://shieldcn.dev/badge/Next.js-16-000000.svg?logo=nextdotjs&variant=secondary" /></a>
  <a href="https://react.dev"><img alt="React 19" src="https://shieldcn.dev/badge/React-19-61DAFB.svg?logo=react&variant=secondary" /></a>
  <a href="https://www.typescriptlang.org"><img alt="TypeScript strict" src="https://shieldcn.dev/badge/TypeScript-strict-3178C6.svg?logo=typescript&variant=secondary" /></a>
  <a href="https://bun.sh"><img alt="Bun" src="https://shieldcn.dev/badge/Bun-runtime-000000.svg?logo=bun&variant=secondary" /></a>
  <a href="https://orm.drizzle.team"><img alt="SQLite with Drizzle" src="https://shieldcn.dev/badge/SQLite-Drizzle-003B57.svg?logo=sqlite&variant=secondary" /></a>
</p>

A self-hosted tool to build, import and tailor CVs.

- **Import** an existing CV from PDF, DOCX, plain text or [JSON Resume](https://jsonresume.org/schema).
- **Edit** with a live preview.
- **Tailor** a copy for each job you apply to.
- **Restyle** at any time with seven templates.
- **Export** to an ATS-friendly PDF with selectable text, or to Markdown or JSON.

## Getting Started

**Requirements:** [Bun](https://bun.sh), Node.js 24+

```bash
bun install
cp .env.example .env    # set an LLM API key
bun run pdf:install     # Chromium for PDF export (once)
bun run dev             # http://localhost:3000
```

The SQLite database is created in `data/` and migrated on start.

## Configuration

| Variable                   | Description                                     |
| -------------------------- | ----------------------------------------------- |
| `DATABASE_URL`             | SQLite path, default `file:./data/cv-studio.db` |
| `LLM_PROVIDER`             | `openai` or `anthropic`                         |
| `LLM_MODEL`                | Optional model override                         |
| `OPENAI_API_KEY`           | Required for `openai`                           |
| `ANTHROPIC_API_KEY`        | Required for `anthropic`                        |
| `CHROMIUM_EXECUTABLE_PATH` | Optional custom Chromium                        |

Without an LLM key, everything works except importing PDF, DOCX and text.

## Scripts

| Command               | Description              |
| --------------------- | ------------------------ |
| `bun run dev`         | Dev server               |
| `bun run build`       | Production build         |
| `bun run start`       | Run production build     |
| `bun run check`       | Typecheck + lint + tests |
| `bun test`            | Unit tests               |
| `bun run format`      | Prettier                 |
| `bun run db:generate` | Generate a migration     |
| `bun run db:studio`   | Browse the database      |

## Tech Stack

| Area      | Tools                                             |
| --------- | ------------------------------------------------- |
| Framework | Next.js 16 (App Router, React Compiler), React 19 |
| Language  | TypeScript (strict), Zod 4                        |
| UI        | Tailwind CSS 4, Radix UI                          |
| Data      | SQLite (libSQL), Drizzle ORM                      |
| AI        | AI SDK with OpenAI or Anthropic                   |
| Files     | unpdf, mammoth, Playwright (PDF rendering)        |
