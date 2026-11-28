/** "github.com/x" → "https://github.com/x", "a@b.c" → "mailto:a@b.c" */
export function withProtocol(url: string): string {
  if (!url || /^[a-z][a-z0-9+.-]*:/i.test(url)) return url
  if (url.includes("@") && !url.includes("/")) return `mailto:${url}`
  return `https://${url}`
}

export function displayUrl(url: string): string {
  return url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")
}
