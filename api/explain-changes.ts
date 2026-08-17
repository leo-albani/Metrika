import { generateJson } from './_lib/geminiClient'
import { EXPLAIN_SCHEMA } from './_lib/schemas'
import { buildExplainChangesPrompt } from './_lib/prompts'

interface RequestBody {
  previousText: string
  newText: string
  theme: string
}

export default async function handler(request: Request): Promise<Response> {
  if (request.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 })
  }

  try {
    const body = (await request.json()) as RequestBody
    const prompt = buildExplainChangesPrompt(body.previousText, body.newText, body.theme)
    const result = await generateJson<{ explanation: string }>(prompt, {
      schema: EXPLAIN_SCHEMA,
      temperature: 0.7,
    })
    return Response.json(result)
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : 'Errore sconosciuto' }, { status: 500 })
  }
}
