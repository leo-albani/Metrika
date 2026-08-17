import type { LyricLine } from '../parser/parseLyrics'
import { lookupWord, normalizeWord } from './dictionary'
import { estimateRhyme, estimateStress, estimateSyllables } from './fallback'
import { isFunctionWord } from './functionWords'

export interface WordMetrics {
  word: string
  syllables: number
  stress: string
  rhyme: string
  source: 'dict' | 'fallback'
}

export interface TextMetrics {
  words: WordMetrics[]
  syllableCount: number
  stressPattern: string
  rhymeKey: string
}

export interface LineMetrics extends TextMetrics {
  lineId: string
}

/** Scheletro metrico minimo di una riga: quanto basta per generare il prompt e verificare una riscrittura. */
export type LineSkeleton = Pick<LineMetrics, 'lineId' | 'syllableCount' | 'stressPattern' | 'rhymeKey'>

export function toSkeleton(metrics: LineMetrics): LineSkeleton {
  const { lineId, syllableCount, stressPattern, rhymeKey } = metrics
  return { lineId, syllableCount, stressPattern, rhymeKey }
}

function tokenize(text: string): string[] {
  return text.split(/\s+/).filter(Boolean)
}

/** Un monosillabo isolato è marcato "1" dal CMU dict per convenzione lessicale; a livello di riga
 * le parole funzionali (articoli, pronomi, preposizioni...) sono normalmente deboli. */
function sentenceLevelStress(word: string, syllables: number, stress: string): string {
  if (syllables === 1 && isFunctionWord(word)) return '0'
  return stress
}

export async function computeWordMetrics(rawWord: string): Promise<WordMetrics> {
  const normalized = normalizeWord(rawWord)
  const dictEntry = await lookupWord(normalized)

  if (dictEntry) {
    return {
      word: normalized,
      syllables: dictEntry.syllables,
      stress: sentenceLevelStress(normalized, dictEntry.syllables, dictEntry.stress),
      rhyme: dictEntry.rhyme,
      source: 'dict',
    }
  }

  const fallbackWord = normalized || rawWord.toLowerCase()
  const syllables = estimateSyllables(fallbackWord)
  const stress = estimateStress(syllables)
  return {
    word: fallbackWord,
    syllables,
    stress: sentenceLevelStress(fallbackWord, syllables, stress),
    rhyme: estimateRhyme(fallbackWord),
    source: 'fallback',
  }
}

export async function computeTextMetrics(text: string): Promise<TextMetrics> {
  const tokens = tokenize(text)
  const words = await Promise.all(tokens.map(computeWordMetrics))
  const syllableCount = words.reduce((sum, w) => sum + w.syllables, 0)
  const stressPattern = words.map((w) => w.stress).join('')
  const rhymeKey = words.length > 0 ? words[words.length - 1].rhyme : ''

  return { words, syllableCount, stressPattern, rhymeKey }
}

export async function computeLineMetrics(line: LyricLine): Promise<LineMetrics> {
  const metrics = await computeTextMetrics(line.text)
  return { lineId: line.id, ...metrics }
}

export async function computeLineMetricsBatch(lines: LyricLine[]): Promise<Map<string, LineMetrics>> {
  const entries = await Promise.all(lines.map(async (line) => [line.id, await computeLineMetrics(line)] as const))
  return new Map(entries)
}
