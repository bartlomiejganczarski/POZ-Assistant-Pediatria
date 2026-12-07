import type { Visit } from './visit'

export function formatDocumentation(documentation: Visit['documentation']): string {
  return Object.values(documentation).flat()
    .filter(({ text }) => text.trim())
    .map(({ title, text }) => [title.trim(), text.trim()].filter(Boolean).join('\n'))
    .join('\n\n')
}

export async function copyDocumentation(
  text: string,
  clipboard: Pick<Clipboard, 'writeText'> | undefined = navigator.clipboard,
): Promise<void> {
  if (!clipboard) throw new Error('Schowek jest niedostępny')
  await clipboard.writeText(text)
}
