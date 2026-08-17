import type { LineSkeleton } from '../metrics/lineMetrics'
import type { RewrittenLineResult } from './runElaboration'

export interface GroupLineInput {
  lineId: string
  fakeText: string
  skeleton: LineSkeleton
}

export async function rewriteGroupApi(input: {
  songContext: string
  sectionLabel: string | null
  theme?: string
  lines: GroupLineInput[]
}): Promise<RewrittenLineResult[]> {
  const res = await fetch('/api/rewrite-group', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })
  if (!res.ok) throw new Error(`rewrite-group ha risposto ${res.status}`)
  const data = (await res.json()) as { lines: RewrittenLineResult[] }
  return data.lines
}

export async function analyzeApi(
  fullText: string,
  rewrittenText: string,
): Promise<{ analysis: string; themes: string[] }> {
  const res = await fetch('/api/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fullText, rewrittenText }),
  })
  if (!res.ok) throw new Error(`analyze ha risposto ${res.status}`)
  return res.json()
}

export async function explainChangesApi(
  previousText: string,
  newText: string,
  theme: string,
): Promise<{ explanation: string }> {
  const res = await fetch('/api/explain-changes', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ previousText, newText, theme }),
  })
  if (!res.ok) throw new Error(`explain-changes ha risposto ${res.status}`)
  return res.json()
}

export interface RewriteLineResult {
  text: string
  verified: boolean
  attempts: number
  issues: string[]
}

export async function rewriteLineApi(input: {
  songContext: string
  fakeText: string
  currentText: string
  skeleton: LineSkeleton
  instruction: string
}): Promise<RewriteLineResult> {
  const res = await fetch('/api/rewrite-line', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })
  if (!res.ok) throw new Error(`rewrite-line ha risposto ${res.status}`)
  return res.json()
}
