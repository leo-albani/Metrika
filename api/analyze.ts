import { generateJson } from './_lib/geminiClient'
import { ANALYZE_SCHEMA } from './_lib/schemas'
import { buildAnalyzePrompt } from './_lib/prompts'

interface RequestBody {
  fullText: string
  rewrittenText: string
}

export default async function handler(request: Request): Promise<Response> {
  if (request.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 })
  }

  try {
    const body = (await request.json()) as RequestBody
    const prompt = buildAnalyzePrompt(body.fullText, body.rewrittenText)
    const result = await generateJson<{ analysis: string; themes: string[] }>(prompt, {
      schema: ANALYZE_SCHEMA,
      temperature: 0.8,
    })
    return Response.json(result)
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : 'Errore sconosciuto' }, { status: 500 })
  }
}
