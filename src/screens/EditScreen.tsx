import { useState } from 'react'
import type { ParsedSong } from '../lib/parser/parseLyrics'
import { computeTextMetrics, type LineSkeleton } from '../lib/metrics/lineMetrics'
import { rewriteLineApi } from '../lib/pipeline/api'
import type { RewrittenLineResult } from '../lib/pipeline/runElaboration'

interface EditScreenProps {
  song: ParsedSong
  originalText: string
  initialLines: Map<string, RewrittenLineResult>
  skeletonByLineId: Map<string, LineSkeleton>
  onDone: (updated: Map<string, RewrittenLineResult>) => void
}

function EditableLine({
  lineId,
  fakeText,
  value,
  verified,
  issues,
  skeleton,
  songContext,
  onChange,
  onRewritten,
}: {
  lineId: string
  fakeText: string
  value: string
  verified: boolean
  issues: string[]
  skeleton: LineSkeleton | undefined
  songContext: string
  onChange: (text: string) => void
  onRewritten: (result: RewrittenLineResult) => void
}) {
  const [promptOpen, setPromptOpen] = useState(false)
  const [instruction, setInstruction] = useState('')
  const [loading, setLoading] = useState(false)
  const [manualSyllables, setManualSyllables] = useState<number | null>(null)

  const handleManualChange = async (text: string) => {
    onChange(text)
    if (!skeleton) return
    const metrics = await computeTextMetrics(text)
    setManualSyllables(metrics.syllableCount)
  }

  const handlePromptSubmit = async () => {
    if (!skeleton || !instruction.trim()) return
    setLoading(true)
    try {
      const result = await rewriteLineApi({
        songContext,
        fakeText,
        currentText: value,
        skeleton,
        instruction: instruction.trim(),
      })
      onRewritten({ lineId, text: result.text, verified: result.verified, issues: result.issues })
      setManualSyllables(null)
      setInstruction('')
      setPromptOpen(false)
    } catch (err) {
      onRewritten({
        lineId,
        text: value,
        verified: false,
        issues: [err instanceof Error ? err.message : 'errore sconosciuto'],
      })
    } finally {
      setLoading(false)
    }
  }

  const syllableHint =
    manualSyllables !== null && skeleton && manualSyllables !== skeleton.syllableCount
      ? `${manualSyllables}/${skeleton.syllableCount} sillabe`
      : null

  return (
    <div className={`edit-line${verified ? '' : ' unverified'}`}>
      <p className="edit-line-original">{fakeText}</p>
      <input
        className="edit-line-input"
        value={value}
        onChange={(e) => handleManualChange(e.target.value)}
        spellCheck={false}
      />
      <div className="edit-line-meta">
        {syllableHint && <span className="edit-line-hint">{syllableHint}</span>}
        {!syllableHint && !verified && issues.length > 0 && (
          <span className="edit-line-hint">{issues.join(' · ')}</span>
        )}
        <button type="button" className="prompt-toggle" onClick={() => setPromptOpen((v) => !v)}>
          {promptOpen ? 'Annulla' : 'Riscrivi con un prompt'}
        </button>
      </div>

      {promptOpen && (
        <div className="prompt-box">
          <input
            className="prompt-input"
            placeholder='Es. "rendila più malinconica"'
            value={instruction}
            onChange={(e) => setInstruction(e.target.value)}
            autoFocus
          />
          <button type="button" className="prompt-apply" disabled={loading || !instruction.trim()} onClick={handlePromptSubmit}>
            {loading ? '...' : 'Applica'}
          </button>
        </div>
      )}
    </div>
  )
}

function EditScreen({ song, originalText, initialLines, skeletonByLineId, onDone }: EditScreenProps) {
  const [lines, setLines] = useState<Map<string, RewrittenLineResult>>(new Map(initialLines))

  const updateLine = (lineId: string, patch: Partial<RewrittenLineResult>) => {
    setLines((prev) => {
      const next = new Map(prev)
      const current = next.get(lineId)
      if (current) next.set(lineId, { ...current, ...patch })
      return next
    })
  }

  return (
    <div className="app">
      <header className="app-header">
        <img src="/pwa-192x192.png" alt="" className="app-logo" />
        <div>
          <p className="app-title">Metrika</p>
          <p className="app-tagline">Modifica riga per riga</p>
        </div>
      </header>

      <main className="result-main">
        <div className="edit-lines">
          {song.lines.map((line, i) => {
            if (line.kind === 'blank') return <div key={i} className="line-gap" />
            if (line.kind === 'section') return <h2 key={i} className="section-label">{line.label}</h2>
            if (line.kind === 'annotation') return <p key={i} className="annotation-line">[{line.text}]</p>

            const current = lines.get(line.id)
            return (
              <EditableLine
                key={line.id}
                lineId={line.id}
                fakeText={line.text}
                value={current?.text ?? ''}
                verified={current?.verified ?? false}
                issues={current?.issues ?? []}
                skeleton={skeletonByLineId.get(line.id)}
                songContext={originalText}
                onChange={(text) => updateLine(line.id, { text })}
                onRewritten={(result) => updateLine(line.id, result)}
              />
            )
          })}
        </div>
      </main>

      <footer className="app-footer">
        <button type="button" className="submit-button" onClick={() => onDone(lines)}>
          Fatto
        </button>
      </footer>
    </div>
  )
}

export default EditScreen
