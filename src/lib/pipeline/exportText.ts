import type { ParsedSong } from '../parser/parseLyrics'
import type { RewrittenLineResult } from './runElaboration'

/** Ricostruisce il testo finale nella stessa struttura dell'originale, con le righe liriche sostituite dalla riscrittura. */
export function buildFinalText(song: ParsedSong, rewrittenByLineId: Map<string, RewrittenLineResult>): string {
  const lines = song.lines.map((line) => {
    switch (line.kind) {
      case 'blank':
        return ''
      case 'section':
        return `[${line.label}]`
      case 'annotation':
        return `[${line.text}]`
      case 'lyric': {
        const rewritten = rewrittenByLineId.get(line.id)
        const text = rewritten?.text || line.text
        const annotations = line.trailingAnnotations.map((a) => `[${a}]`).join(' ')
        return annotations ? `${text} ${annotations}` : text
      }
    }
  })
  return lines.join('\n')
}
