"use client"

import { useEffect } from "react"

/** Opens the browser print dialog once fonts are in: the no-Chromium fallback */
export function AutoPrint() {
  useEffect(() => {
    void document.fonts.ready.then(() => window.print())
  }, [])
  return null
}
