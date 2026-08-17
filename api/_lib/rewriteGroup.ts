import { generateJson } from './geminiClient'
import { LINES_SCHEMA } from './schemas'
import { verifyLine, type VerifyResult } from './verify'
import { buildCorrectionPrompt, buildGroupPrompt } from './prompts'
import type { GroupLineInput, RewrittenLine } from './types'

const MAX_ATTEMPTS = 3

interface RewriteGroupInput {
  songContext: string
  sectionLabel: string | null
  theme?: string
  lines: GroupLineInput[]
}

/**
 * Genera la riscrittura di un gruppo di righe, verificando e ritentando fino a MAX_ATTEMPTS volte.
 * Il suono finale (rhymeKey) va sempre verificato contro lo scheletro originale di ciascuna riga:
 * se il gruppo ha più righe, questo le fa rimare tra loro; se la riga è isolata (nessun'altra riga
 * rima con lei), il suo scheletro è comunque quello del suono finale originale — dev'essere
 * preservato, non basta che sillabe/accenti tornino con una parola qualsiasi.
 */
export async function rewriteGroup(input: RewriteGroupInput): Promise<RewrittenLine[]> {
  const enforceRhyme = true
  const bestByLine = new Map<string, { text: string; result: VerifyResult }>()

  let pendingLines = input.lines
  let lastCandidates: Record<string, string> = {}
  let lastIssuesByLine: Record<string, string[]> = {}
  let attempt = 0

  while (attempt < MAX_ATTEMPTS && pendingLines.length > 0) {
    attempt += 1

    const prompt =
      attempt === 1
        ? buildGroupPrompt({ ...input, lines: pendingLines })
        : buildCorrectionPrompt({ ...input, lines: pendingLines }, lastCandidates, lastIssuesByLine)

    const response = await generateJson<{ lines: { lineId: string; text: string }[] }>(prompt, {
      schema: LINES_SCHEMA,
      temperature: attempt === 1 ? 0.9 : 0.6,
    })

    const stillFailing: GroupLineInput[] = []
    lastCandidates = {}
    lastIssuesByLine = {}

    for (const lineInput of pendingLines) {
      const candidate = response.lines.find((l) => l.lineId === lineInput.lineId)
      const text = candidate?.text ?? ''
      const result = await verifyLine(text, lineInput.skeleton, { enforceRhyme })

      const prevBest = bestByLine.get(lineInput.lineId)
      if (!prevBest || result.issues.length < prevBest.result.issues.length) {
        bestByLine.set(lineInput.lineId, { text, result })
      }

      lastCandidates[lineInput.lineId] = text
      lastIssuesByLine[lineInput.lineId] = result.issues

      if (!result.ok) stillFailing.push(lineInput)
    }

    pendingLines = stillFailing
  }

  return input.lines.map((lineInput) => {
    const best = bestByLine.get(lineInput.lineId)
    if (!best) {
      return { lineId: lineInput.lineId, text: '', verified: false, attempts: attempt, issues: ['nessuna risposta da Gemini'] }
    }
    return {
      lineId: lineInput.lineId,
      text: best.text,
      verified: best.result.ok,
      attempts: attempt,
      issues: best.result.issues,
    }
  })
}
