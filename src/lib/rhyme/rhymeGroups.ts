import type { SongSection } from '../parser/parseLyrics'
import type { LineMetrics } from '../metrics/lineMetrics'

export interface RhymeGroup {
  id: string
  rhymeKey: string
  lineIds: string[]
}

export interface RhymeAnalysis {
  groups: RhymeGroup[]
  groupByLineId: Map<string, RhymeGroup>
}

/**
 * Raggruppa le righe che condividono lo stesso suono finale, per sezione (strofa/ritornello):
 * il rilevamento non attraversa i confini di sezione.
 */
export function detectRhymeGroups(
  sections: SongSection[],
  metricsByLineId: Map<string, LineMetrics>,
): RhymeAnalysis {
  const groups: RhymeGroup[] = []
  const groupByLineId = new Map<string, RhymeGroup>()
  let groupCounter = 0

  for (const section of sections) {
    const keyToGroup = new Map<string, RhymeGroup>()

    for (const line of section.lines) {
      const metrics = metricsByLineId.get(line.id)
      if (!metrics || !metrics.rhymeKey) continue

      let group = keyToGroup.get(metrics.rhymeKey)
      if (!group) {
        groupCounter += 1
        group = { id: `R${groupCounter}`, rhymeKey: metrics.rhymeKey, lineIds: [] }
        keyToGroup.set(metrics.rhymeKey, group)
        groups.push(group)
      }

      group.lineIds.push(line.id)
      groupByLineId.set(line.id, group)
    }
  }

  return { groups, groupByLineId }
}
