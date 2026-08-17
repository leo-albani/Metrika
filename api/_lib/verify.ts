import './bootstrap'
import { computeTextMetrics, type LineSkeleton } from '../../src/lib/metrics/lineMetrics'

export interface VerifyResult {
  ok: boolean
  syllableMatch: boolean
  stressMatch: boolean
  rhymeMatch: boolean
  actualSyllables: number
  actualStress: string
  actualRhyme: string
  issues: string[]
}

/** Ricalcola sillabe/accenti/rima della riga generata e confronta con lo scheletro atteso. */
export async function verifyLine(
  candidateText: string,
  skeleton: LineSkeleton,
  options: { enforceRhyme: boolean },
): Promise<VerifyResult> {
  const metrics = await computeTextMetrics(candidateText)

  const syllableMatch = metrics.syllableCount === skeleton.syllableCount
  const stressMatch = metrics.stressPattern === skeleton.stressPattern
  const rhymeMatch = !options.enforceRhyme || metrics.rhymeKey === skeleton.rhymeKey

  const issues: string[] = []
  if (!syllableMatch) {
    issues.push(`sillabe attese ${skeleton.syllableCount}, generate ${metrics.syllableCount}`)
  }
  if (!stressMatch) {
    issues.push(`accenti attesi ${skeleton.stressPattern}, generati ${metrics.stressPattern}`)
  }
  if (options.enforceRhyme && !rhymeMatch) {
    issues.push(`rima attesa ~${skeleton.rhymeKey}, generata ${metrics.rhymeKey}`)
  }

  return {
    ok: syllableMatch && stressMatch && rhymeMatch,
    syllableMatch,
    stressMatch,
    rhymeMatch,
    actualSyllables: metrics.syllableCount,
    actualStress: metrics.stressPattern,
    actualRhyme: metrics.rhymeKey,
    issues,
  }
}
