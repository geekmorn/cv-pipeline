import "server-only"

import { env } from "@env"
import { type Browser, chromium } from "playwright-core"

const globalForBrowser = globalThis as unknown as {
  cvStudioBrowser?: Promise<Browser>
}

export class PdfRendererUnavailableError extends Error {
  constructor(cause: unknown) {
    super(
      "Chromium is not available for PDF export. Run `bun run pdf:install` or set CHROMIUM_EXECUTABLE_PATH.",
      { cause },
    )
    this.name = "PdfRendererUnavailableError"
  }
}

async function launch(): Promise<Browser> {
  try {
    const browser = await chromium.launch({
      headless: true,
      executablePath: env.CHROMIUM_EXECUTABLE_PATH,
    })
    browser.on("disconnected", () => {
      globalForBrowser.cvStudioBrowser = undefined
    })
    return browser
  } catch (error) {
    globalForBrowser.cvStudioBrowser = undefined
    throw new PdfRendererUnavailableError(error)
  }
}

function getBrowser(): Promise<Browser> {
  globalForBrowser.cvStudioBrowser ??= launch()
  return globalForBrowser.cvStudioBrowser
}

/**
 * Prints a page of this app (the /print route) to PDF. The same React
 * template renders the editor preview, so the PDF matches what was on screen.
 */
export async function renderPdf(
  url: string,
  paper: "A4" | "Letter",
): Promise<Uint8Array> {
  const browser = await getBrowser()
  const context = await browser.newContext()
  try {
    const page = await context.newPage()
    const response = await page.goto(url, { waitUntil: "networkidle" })
    if (!response?.ok()) {
      throw new Error(`Print page answered ${response?.status() ?? "nothing"}`)
    }
    await page.evaluate(() => document.fonts.ready)
    return await page.pdf({
      format: paper,
      printBackground: true,
      preferCSSPageSize: true,
    })
  } finally {
    await context.close()
  }
}
