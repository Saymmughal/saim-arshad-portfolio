const PALETTES = [
  ['#7f1d1d', '#ef4444'],
  ['#9a3412', '#f97316'],
  ['#78350f', '#d97706'],
  ['#881337', '#fb7185'],
  ['#44403c', '#a8a29e'],
  ['#7c2d12', '#fb923c'],
  ['#3f1d1d', '#b45309'],
  ['#1c1917', '#78716c'],
] as const

function lettersOf(value: string) {
  return [...value].filter((char) => /\p{L}/u.test(char))
}

export function avatarInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return 'U'
  if (parts.length === 1) return lettersOf(parts[0]).slice(0, 2).join('').toUpperCase() || 'U'
  const first = lettersOf(parts[0])[0] || ''
  const last = lettersOf(parts[parts.length - 1])[0] || ''
  return `${first}${last}`.toUpperCase() || 'U'
}

function hashName(name: string) {
  let hash = 0
  for (const char of name.trim().toLowerCase()) hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  return hash
}

export function avatarFallback(name: string) {
  const initials = avatarInitials(name)
  const [start, end] = PALETTES[hashName(name || 'guest') % PALETTES.length]
  const fontSize = initials.length > 1 ? 46 : 54
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" role="img" aria-label="${initials}">
  <defs>
    <linearGradient id="g" x1="12%" y1="8%" x2="92%" y2="96%">
      <stop offset="0%" stop-color="${start}"/>
      <stop offset="100%" stop-color="${end}"/>
    </linearGradient>
    <radialGradient id="h" cx="32%" cy="24%" r="70%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.28"/>
      <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <circle cx="64" cy="64" r="64" fill="url(#g)"/>
  <circle cx="64" cy="64" r="64" fill="url(#h)"/>
  <circle cx="64" cy="64" r="60.5" fill="none" stroke="#ffffff" stroke-opacity="0.22" stroke-width="2"/>
  <text x="64" y="66" text-anchor="middle" dominant-baseline="middle" fill="#fffaf7" font-family="ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif" font-size="${fontSize}" font-weight="700" letter-spacing="1">${initials}</text>
</svg>`
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}
