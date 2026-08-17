import { rewriteGroup } from './_lib/rewriteGroup'
import type { GroupLineInput } from './_lib/types'

interface RequestBody {
  songContext: string
  sectionLabel: string | null
  theme?: string
  lines: GroupLineInput[]
}

export default async function handler(request: Request): Promise<Response> {
  if (request.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 })
  }

  try {
    const body = (await request.json()) as RequestBody
    const lines = await rewriteGroup(body)
    return Response.json({ lines })
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : 'Errore sconosciuto' }, { status: 500 })
  }
}
