export const SOCIALS = [
  { id: 'fetlife', label: 'Fetlife' },
  { id: 'bluesky', label: 'Bluesky' },
  { id: 'barq', label: 'BARQ' },
  { id: 'telegram', label: 'Telegram' },
  { id: 'signal', label: 'Signal' },
  { id: 'discord', label: 'Discord' },
  { id: 'website', label: 'Personal website' },
] as const

/**
 * Makes a safe link from the website of a profile. Another person wrote the text, so only web
 * addresses are permitted. Returns null for all other text.
 */
export function websiteUrl(text: string): string | null {
  const value = text.trim()
  try {
    const url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(value) ? value : `https://${value}`)
    const safe = ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password
    return safe && url.hostname.includes('.') ? url.href : null
  } catch {
    return null
  }
}
