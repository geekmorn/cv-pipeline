# CV Pipeline

A self-hosted tool to build, import and tailor CVs. 
Import an existing CV from PDF, DOCX, text or [JSON Resume](https://jsonresume.org/schema), edit it with a live preview, make a copy for each job you apply to, and switch between six templates at any time. Export to an ATS-friendly PDF with selectable text, Markdown or JSON.


## Tech Stack

| Area      | Tools                                                |
| --------- | ---------------------------------------------------- |
| Runtime   | Bun, Node.js                                         |
| Framework | Next.js 16 (App Router, React Compiler), React 19    |
| Language  | TypeScript (strict), Zod 4                           |
| UI        | Tailwind CSS 4, Radix UI                             |
| Data      | SQLite (libSQL), Drizzle ORM                         |
| AI        | AI SDK — OpenAI or Anthropic                         |
| Files     | unpdf, mammoth, Playwright (PDF rendering)           |

## Getting Started

**Requirements:** [Bun](https://bun.sh), Node.js 24+

```bash
bun install
cp .env.example .env    # set an LLM API key
bun run pdf:install     # Chromium for PDF export (once)
bun run dev             # http://localhost:3000
```

The database is created in `data/` and migrates on start.

## Configuration

| Variable                   | Description                                      |
| -------------------------- | ------------------------------------------------ |
| `DATABASE_URL`             | SQLite path, default `file:./data/cv-studio.db`  |
| `LLM_PROVIDER`             | `openai` or `anthropic`                          |
| `LLM_MODEL`                | Optional model override                          |
| `OPENAI_API_KEY`           | Required for `openai`                            |
| `ANTHROPIC_API_KEY`        | Required for `anthropic`                         |
| `CHROMIUM_EXECUTABLE_PATH` | Optional custom Chromium                         |

Without an LLM key everything works except importing PDF/DOCX/text.

## Scripts

| Command               | Description                     |
| --------------------- | ------------------------------- |
| `bun run dev`         | Dev server                      |
| `bun run build`       | Production build                |
| `bun run start`       | Run production build            |
| `bun run check`       | Typecheck + lint + tests        |
| `bun test`            | Unit tests                      |
| `bun run format`      | Prettier                        |
| `bun run db:generate` | Generate a migration            |
| `bun run db:studio`   | Browse the database             |
