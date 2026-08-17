import type { LineSkeleton } from '../../src/lib/metrics/lineMetrics'

export interface GroupLineInput {
  lineId: string
  fakeText: string
  skeleton: LineSkeleton
}

export interface RewrittenLine {
  lineId: string
  text: string
  verified: boolean
  attempts: number
  issues: string[]
}
