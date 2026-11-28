# CV Studio

Create, import and tailor CVs, then download them as PDF.

- **From scratch or from your existing CV.** Upload a PDF, DOCX, TXT/MD or JSON. Text is parsed into sections by an LLM that keeps your wording; JSON (a CV Studio export or [JSON Resume](https://jsonresume.org/schema)) maps directly without an LLM.
- **A base CV, tailored per job.** "Tailor for a job" copies a CV, asks which job it is for, and groups the copy under its base CV. Copies are independent: nothing is synced.
- **Editor** with live preview, autosave, undo/redo, section reorder/hide/rename, and `**bold**` emphasis (⌘B).
- **Templates:** Classic (one column, the safest for ATS), Modern (accent color plus a side column), Compact (dense, headings in a gutter). Accent color, font, size, spacing, A4/Letter.
- **Export:** PDF (headless Chromium, text layer stays selectable), Markdown, JSON (re-importable). Browser print is the fallback.

## Stack

Bun · Next.js 16 (App Router, Turbopack, React Compiler) · React 19 · TypeScript (strict) · Tailwind CSS 4 · Radix UI · Drizzle ORM + SQLite (libSQL) · Zod 4 · AI SDK 7 (OpenAI or Anthropic) · unpdf + mammoth · Playwright (PDF)

The tooling and conventions come from the `makaroni` project.

## Setup

```bash
bun install
cp .env.example .env        # add OPENAI_API_KEY (or LLM_PROVIDER=anthropic + ANTHROPIC_API_KEY)
bun run pdf:install         # Chromium for PDF export, once
bun run dev                 # http://localhost:3000
```

The SQLite database lives in `data/` (gitignored) and migrates itself on start. Without an LLM key everything works except parsing PDF/DOCX/text imports.

| Script | |
| --- | --- |
| `bun run dev` / `build` / `start` | Next.js |
| `bun run check` | typecheck + lint + tests |
| `bun test` | unit tests (`test/`) |
| `bun run db:generate` | new migration after editing `src/server/db/schema.ts` |
| `bun run db:studio` | browse the database |

There is no authentication: run it locally or in a closed network.

## Layout

```
src/
  domain/cv/        CV schema (Zod), design settings, dates, rich text, factories
  server/
    db/             Drizzle schema + client (migrates on first use)
    cv/             repository + server actions
    import/         text extraction, JSON Resume mapping, LLM parsing
    export/         Markdown, PDF (Chromium)
    llm/            provider/model selection
  templates/        CvRender + Classic / Modern / Compact (shared markup)
  features/
    dashboard/      CV grid, new/import dialogs
    editor/         editor state (immer, autosave, undo), panels, preview
  app/
    (studio)/       dashboard and editor pages
    print/[id]/     bare page that is printed to PDF
    api/cv/[id]/export   ?format=pdf|md|json
  ui/               shadcn-style primitives
```

### How the pieces fit

`CvDocument` holds the content and `CvDesign` the look. Both are stored as JSON columns on a `cvs` row, and every CV is a row. A tailored CV is a copy with `parentId` set to its base CV (always a base, so groups are one level deep) and `note` holding the target job. After the copy, the two CVs don't share anything.

Import pipeline: file → text (unpdf / mammoth) → either a deterministic JSON mapping, or `generateText` with `Output.object` using a strict extraction schema (every key required, nullable instead of optional) → normalized into `CvDocument` with ids. The extracted text is stored, so a CV can be re-parsed later from the Source tab.

The editor preview and the PDF both render `CvRender`. The PDF route opens `/print/:id` in headless Chromium and prints it, with `@page` setting size and margins.
