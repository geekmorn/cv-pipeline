import "../styles/globals.css"

import type { Metadata } from "next"
import type { ReactNode } from "react"
import { Toaster } from "sonner"

import { cn } from "@/lib/cn"
import { fontVariables } from "@/lib/fonts"
import { ThemeProvider } from "@/ui/theme-provider"

export const metadata: Metadata = {
  title: { default: "CV Pipeline", template: "%s · CV Pipeline" },
  description: "Create, import and tailor CVs; export them as PDF.",
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        suppressHydrationWarning
        className={cn("min-h-svh font-sans antialiased", fontVariables)}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem
          storageKey="theme"
          disableTransitionOnChange
        >
          {children}
          <Toaster richColors position="bottom-right" />
        </ThemeProvider>
      </body>
    </html>
  )
}
