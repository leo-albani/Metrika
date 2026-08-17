import { parseLyrics, groupBySections, type ParsedSong } from '../parser/parseLyrics'
import { computeLineMetricsBatch, toSkeleton, type LineSkeleton } from '../metrics/lineMetrics'
import { detectRhymeGroups } from '../rhyme/rhymeGroups'
import { analyzeApi, rewriteGroupApi } from './api'
import { buildFinalText } from './exportText'

export interface RewrittenLineResult {
  lineId: string
  text: string
  verified: boolean
  issues: string[]
}

export interface ElaborationResult {
  song: ParsedSong
  rewrittenByLineId: Map<string, RewrittenLineResult>
  skeletonByLineId: Map<string, LineSkeleton>
  analysis: string
  themes: string[]
}

/**
 * Esegue l'intera prima elaborazione: parsing, metrica, rilevamento rime, poi la riscrittura di
 * ogni gruppo di rima (batch paralleli, come da CLAUDE.md 2e, per restare sotto i limiti di
 * timeout). L'analisi (parere + temi alternativi) viene generata DOPO, perché deve poter
 * descrivere anche il testo riscritto finale, non solo l'originale fake English — viene saltata
 * se è già stato scelto un tema (in quel caso la spiegazione arriva da explainChangesApi).
 */
export async function runElaboration(rawText: string, theme?: string): Promise<ElaborationResult> {
  const song = parseLyrics(rawText)
  const sections = groupBySections(song)
  const allLines = sections.flatMap((s) => s.lines)
  const lineById = new Map(allLines.map((l) => [l.id, l]))
  const metricsByLineId = await computeLineMetricsBatch(allLines)
  const { groups } = detectRhymeGroups(sections, metricsByLineId)

  const sectionLabelByLineId = new Map<string, string | null>()
  for (const section of sections) {
    for (const line of section.lines) sectionLabelByLineId.set(line.id, section.label)
  }

  const groupPromises = groups.map(async (group) => {
    const lineInputs = group.lineIds.map((id) => {
      const line = lineById.get(id)!
      const metrics = metricsByLineId.get(id)!
      return { lineId: id, fakeText: line.text, skeleton: toSkeleton(metrics) }
    })
    const sectionLabel = sectionLabelByLineId.get(group.lineIds[0]) ?? null

    try {
      return await rewriteGroupApi({ songContext: rawText, sectionLabel, lines: lineInputs, theme })
    } catch (err) {
      const message = err instanceof Error ? err.message : 'errore sconosciuto'
      return lineInputs.map((li) => ({ lineId: li.lineId, text: li.fakeText, verified: false, issues: [message] }))
    }
  })

  const groupResults = await Promise.all(groupPromises)

  const rewrittenByLineId = new Map<string, RewrittenLineResult>()
  for (const groupResult of groupResults) {
    for (const line of groupResult) rewrittenByLineId.set(line.lineId, line)
  }

  const skeletonByLineId = new Map<string, LineSkeleton>()
  for (const [lineId, metrics] of metricsByLineId) skeletonByLineId.set(lineId, toSkeleton(metrics))

  const analyzeResult = theme
    ? { analysis: '', themes: [] as string[] }
    : await analyzeApi(rawText, buildFinalText(song, rewrittenByLineId))

  return {
    song,
    rewrittenByLineId,
    skeletonByLineId,
    analysis: analyzeResult.analysis,
    themes: analyzeResult.themes,
  }
}
