import { generateJson } from './_lib/geminiClient'
import { LINES_SCHEMA } from './_lib/schemas'
import { verifyLine } from './_lib/verify'
import { buildLineRewritePrompt } from './_lib/prompts'
import type { LineSkeleton } from '../src/lib/metrics/lineMetrics'

const MAX_ATTEMPTS = 3

interface RequestBody {
  songContext: string
  fakeText: string
  currentText: string
  skeleton: LineSkeleton
  instruction: string
}

export default async function handler(request: Request): Promise<Response> {
  if (request.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 })
  }

  try {
    const body = (await request.json()) as RequestBody
    const enforceRhyme = Boolean(body.skeleton.rhymeKey)

    let attempt = 0
    let best: { text: string; issues: string[]; ok: boolean } | null = null
    let previousAttempt: string | undefined
    let previousIssues: string[] | undefined

    while (attempt < MAX_ATTEMPTS) {
      attempt += 1
      const prompt = buildLineRewritePrompt({ ...body, previousAttempt, previousIssues })
      const response = await generateJson<{ lines: { lineId: string; text: string }[] }>(prompt, {
        schema: LINES_SCHEMA,
        temperature: attempt === 1 ? 0.9 : 0.6,
      })
      const text = response.lines[0]?.text ?? ''
      const result = await verifyLine(text, body.skeleton, { enforceRhyme })

      if (!best || result.issues.length < best.issues.length) {
        best = { text, issues: result.issues, ok: result.ok }
      }
      if (result.ok) break

      previousAttempt = text
      previousIssues = result.issues
    }

    return Response.json({
      text: best?.text ?? '',
      verified: best?.ok ?? false,
      attempts: attempt,
      issues: best?.issues ?? [],
    })
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : 'Errore sconosciuto' }, { status: 500 })
  }
}
