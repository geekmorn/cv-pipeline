import { parseRichText } from "@/domain/cv"

export function RichText({ text }: { text: string }) {
  return parseRichText(text).map((segment, index) =>
    segment.bold ? (
      <strong key={index}>{segment.text}</strong>
    ) : (
      <span key={index}>{segment.text}</span>
    ),
  )
}
