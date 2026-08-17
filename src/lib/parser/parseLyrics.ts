export type LineNode =
  | { kind: 'blank'; raw: string }
  | { kind: 'section'; raw: string; label: string }
  | { kind: 'annotation'; raw: string; text: string }
  | { kind: 'lyric'; raw: string; id: string; text: string; trailingAnnotations: string[] }

export type LyricLine = Extract<LineNode, { kind: 'lyric' }>

export interface ParsedSong {
  lines: LineNode[]
}

export interface SongSection {
  label: string | null
  lines: LyricLine[]
}

const SECTION_KEYWORDS = [
  'intro',
  'outro',
  'verse',
  'chorus',
  'pre-chorus',
  'prechorus',
  'post-chorus',
  'postchorus',
  'bridge',
  'hook',
  'pre-hook',
  'refrain',
  'interlude',
  'break',
  'breakdown',
  'instrumental',
  'solo',
  'drop',
  'build',
  'buildup',
  'vamp',
  'coda',
]

function isSectionLabel(content: string): boolean {
  const normalized = content.trim().toLowerCase()
  return SECTION_KEYWORDS.some((kw) => normalized === kw || normalized.startsWith(`${kw} `))
}

/**
 * Divide il testo in righe classificate: sezioni ([Verse 1]), didascalie ([male vocals]),
 * righe liriche (con eventuali frammenti tra [] rimossi e conservati per la ricostruzione), righe vuote.
 */
export function parseLyrics(input: string): ParsedSong {
  const rawLines = input.split(/\r\n|\r|\n/)
  let lyricCounter = 0

  const lines: LineNode[] = rawLines.map((raw) => {
    const trimmed = raw.trim()

    if (trimmed === '') {
      return { kind: 'blank', raw }
    }

    const fullBracketMatch = trimmed.match(/^\[([^\]]*)\]$/)
    if (fullBracketMatch) {
      const content = fullBracketMatch[1].trim()
      return isSectionLabel(content)
        ? { kind: 'section', raw, label: content }
        : { kind: 'annotation', raw, text: content }
    }

    const trailingAnnotations: string[] = []
    const text = trimmed
      .replace(/\[([^\]]*)\]/g, (_match, inner: string) => {
        trailingAnnotations.push(inner.trim())
        return ''
      })
      .replace(/\s+/g, ' ')
      .trim()

    if (text === '') {
      return { kind: 'annotation', raw, text: trailingAnnotations.join(' ') }
    }

    lyricCounter += 1
    return { kind: 'lyric', raw, id: `L${lyricCounter}`, text, trailingAnnotations }
  })

  return { lines }
}

/** Raggruppa le righe liriche per sezione, per lo scoping dell'analisi rime (per strofa/ritornello). */
export function groupBySections(song: ParsedSong): SongSection[] {
  const groups: SongSection[] = []
  let current: SongSection = { label: null, lines: [] }

  for (const line of song.lines) {
    if (line.kind === 'section') {
      if (current.lines.length > 0) groups.push(current)
      current = { label: line.label, lines: [] }
    } else if (line.kind === 'lyric') {
      current.lines.push(line)
    }
  }
  if (current.lines.length > 0) groups.push(current)

  return groups
}
