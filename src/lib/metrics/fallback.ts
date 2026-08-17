const VOWEL_GROUPS_RE = /[aeiouy]+/gi

/** Conteggio sillabe per parole fuori dizionario: gruppi di vocali/dittonghi, con correzione per "e" muta finale. */
export function estimateSyllables(word: string): number {
  const w = word.toLowerCase()
  if (w.length === 0) return 0

  const groups = w.match(VOWEL_GROUPS_RE) ?? []
  let count = groups.length

  if (w.endsWith('e') && !w.endsWith('le') && count > 1) {
    count -= 1
  }

  return Math.max(1, count)
}

/** Euristica accento per parole OOV: accento primario sulla prima sillaba, resto debole. */
export function estimateStress(syllableCount: number): string {
  if (syllableCount <= 1) return '1'
  return '1' + '0'.repeat(syllableCount - 1)
}

/** Suono finale approssimato dalla grafia: ultimo gruppo vocalico + coda consonantica fino a fine parola. */
export function estimateRhyme(word: string): string {
  const w = word.toLowerCase()
  const match = w.match(/[aeiouy]+[^aeiouy]*$/i)
  return match ? match[0] : w.slice(-3)
}
