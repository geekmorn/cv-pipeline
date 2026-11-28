<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Project rules

- Bun is the package manager, script runner and test runner (`bun test`). Next itself runs on Node.
- `bun run check` = typecheck + lint + tests; keep it green.
- One CV shape: `src/domain/cv/schema.ts`. Importers produce it, templates render it, exporters read it. Change the schema there and nowhere else; stored JSON is re-parsed on read, so new fields need defaults.
- Content (`CvDocument`) and look (`CvDesign`) are separate, so any CV can switch templates.
- Templates (`src/templates`) are server-safe React (no hooks, no `"use client"`). They share the markup in `sections.tsx`; each template only styles it (`src/styles/cv.css`). Keep PDF text plain and in reading order (ATS).
- PDF = headless Chromium printing `/print/[id]`, the same component as the editor preview.
- Render templates as elements (`<Template />`), never call them as functions: the React Compiler gives each component its own memo cache.
- Server-only modules import `"server-only"`; env goes through `@env` (t3-env), never `process.env`.
- Schema changes: edit `src/server/db/schema.ts`, then `bun run db:generate`; migrations apply on startup.
- No auth: single-user tool for a closed network.
