import { useState } from 'react'
import type { ParsedSong } from '../lib/parser/parseLyrics'
import type { RewrittenLineResult } from '../lib/pipeline/runElaboration'
import { buildFinalText } from '../lib/pipeline/exportText'

interface ResultScreenProps {
  song: ParsedSong
  rewrittenByLineId: Map<string, RewrittenLineResult>
  analysisLabel: string
  analysisText: string
  themes: string[]
  onNuovoTesto: () => void
  onModifica: () => void
  onRiscriviTema: () => void
}

type CopyState = 'idle' | 'copied' | 'failed'

/** Fallback per quando la Clipboard API è bloccata (permessi negati, contesto non sicuro, ecc.). */
function legacyCopy(text: string): boolean {
  const textarea = document.createElement('textarea')
  textarea.value = text
  textarea.style.position = 'fixed'
  textarea.style.opacity = '0'
  document.body.appendChild(textarea)
  textarea.focus()
  textarea.select()
  let ok = false
  try {
    ok = document.execCommand('copy')
  } catch {
    ok = false
  }
  document.body.removeChild(textarea)
  return ok
}

function CopyIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="9" y="9" width="13" height="13" rx="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
  )
}

function ResultScreen({
  song,
  rewrittenByLineId,
  analysisLabel,
  analysisText,
  themes,
  onNuovoTesto,
  onModifica,
  onRiscriviTema,
}: ResultScreenProps) {
  const [copyState, setCopyState] = useState<CopyState>('idle')

  const unverifiedCount = [...rewrittenByLineId.values()].filter((l) => !l.verified).length

  const handleCopy = async () => {
    const text = buildFinalText(song, rewrittenByLineId)
    let ok = false
    try {
      await navigator.clipboard.writeText(text)
      ok = true
    } catch {
      ok = legacyCopy(text)
    }
    setCopyState(ok ? 'copied' : 'failed')
    setTimeout(() => setCopyState('idle'), 2000)
  }

  return (
    <div className="app">
      <header className="app-header">
        <img src="/pwa-192x192.png" alt="" className="app-logo" />
        <div>
          <p className="app-title">Metrika</p>
          <button type="button" className="link-button" onClick={onNuovoTesto}>
            ← Nuovo testo
          </button>
        </div>
      </header>

      <main className="result-main">
        {analysisText && (
          <section className="analysis-card">
            <p className="analysis-label">{analysisLabel}</p>
            <p className="analysis-text">{analysisText}</p>
            {themes.length > 0 && (
              <div className="theme-chips">
                {themes.map((theme) => (
                  <span key={theme} className="theme-chip">
                    {theme}
                  </span>
                ))}
              </div>
            )}
          </section>
        )}

        {unverifiedCount > 0 && (
          <p className="unverified-banner">
            {unverifiedCount} riga{unverifiedCount > 1 ? 'he' : ''} da rivedere a mano (evidenziate sotto)
          </p>
        )}

        <section className="lyrics-card">
          <div className="lyrics-card-header">
            <p className="lyrics-card-label">Testo riscritto</p>
            <button type="button" className="copy-icon-button" onClick={handleCopy}>
              <CopyIcon />
              {copyState === 'copied' ? 'Copiato!' : copyState === 'failed' ? 'Riprova' : 'Copia'}
            </button>
          </div>

          <div className="lyrics-result">
            {song.lines.map((line, i) => {
              if (line.kind === 'blank') return <div key={i} className="line-gap" />
              if (line.kind === 'section') return <h2 key={i} className="section-label">{line.label}</h2>
              if (line.kind === 'annotation') return <p key={i} className="annotation-line">[{line.text}]</p>

              const rewritten = rewrittenByLineId.get(line.id)
              const verified = rewritten?.verified ?? false
              return (
                <p
                  key={i}
                  className={`lyric-result-line${verified ? '' : ' unverified'}`}
                  title={!verified && rewritten ? rewritten.issues.join(' · ') : undefined}
                >
                  {rewritten?.text || line.text}
                  {line.trailingAnnotations.map((a) => (
                    <span key={a} className="inline-annotation"> [{a}]</span>
                  ))}
                </p>
              )
            })}
          </div>
        </section>
      </main>

      <footer className="app-footer result-footer">
        <button type="button" className="secondary-button" onClick={onRiscriviTema}>
          Riscrivi con altro tema
        </button>
        <button type="button" className="submit-button" onClick={onModifica}>
          Modifica
        </button>
      </footer>
    </div>
  )
}

export default ResultScreen
