import { useState } from 'react'
import './App.css'
import InputScreen from './screens/InputScreen'
import ResultScreen from './screens/ResultScreen'
import ThemeScreen from './screens/ThemeScreen'
import EditScreen from './screens/EditScreen'
import { runElaboration, type ElaborationResult, type RewrittenLineResult } from './lib/pipeline/runElaboration'
import { explainChangesApi } from './lib/pipeline/api'
import { buildFinalText } from './lib/pipeline/exportText'

type Stage = 'input' | 'loading' | 'result' | 'theme' | 'editing'

interface DisplayText {
  label: string
  text: string
}

function App() {
  const [stage, setStage] = useState<Stage>('input')
  const [loadingMessage, setLoadingMessage] = useState('Sto riscrivendo la canzone...')
  const [originalText, setOriginalText] = useState('')
  const [result, setResult] = useState<ElaborationResult | null>(null)
  const [displayText, setDisplayText] = useState<DisplayText>({ label: '', text: '' })
  const [inputError, setInputError] = useState<string | null>(null)
  const [themeError, setThemeError] = useState<string | null>(null)

  const handleElabora = async (lyrics: string) => {
    setOriginalText(lyrics)
    setInputError(null)
    setLoadingMessage('Sto riscrivendo la canzone...')
    setStage('loading')
    try {
      const elaboration = await runElaboration(lyrics)
      setResult(elaboration)
      setDisplayText({ label: 'Il parere di Metrika', text: elaboration.analysis })
      setStage('result')
    } catch (err) {
      setInputError(err instanceof Error ? err.message : "Errore sconosciuto durante l'elaborazione")
      setStage('input')
    }
  }

  const handleThemeSubmit = async (theme: string) => {
    if (!result) return
    const previousFinalText = buildFinalText(result.song, result.rewrittenByLineId)
    const previousThemes = result.themes

    setThemeError(null)
    setLoadingMessage('Sto riscrivendo con il nuovo tema...')
    setStage('loading')
    try {
      const elaboration = await runElaboration(originalText, theme)
      const newFinalText = buildFinalText(elaboration.song, elaboration.rewrittenByLineId)
      const { explanation } = await explainChangesApi(previousFinalText, newFinalText, theme)

      setResult({ ...elaboration, themes: previousThemes })
      setDisplayText({ label: 'Cosa è cambiato', text: explanation })
      setStage('result')
    } catch (err) {
      setThemeError(err instanceof Error ? err.message : 'Errore sconosciuto durante la riscrittura')
      setStage('theme')
    }
  }

  const handleEditDone = (updated: Map<string, RewrittenLineResult>) => {
    if (!result) return
    setResult({ ...result, rewrittenByLineId: updated })
    setStage('result')
  }

  const handleNuovoTesto = () => {
    setResult(null)
    setOriginalText('')
    setStage('input')
  }

  if (stage === 'loading') {
    return (
      <div className="app app-loading">
        <img src="/pwa-192x192.png" alt="" className="app-logo loading-logo" />
        <p>{loadingMessage}</p>
      </div>
    )
  }

  if (stage === 'theme' && result) {
    return (
      <ThemeScreen
        suggestedThemes={result.themes}
        errorMessage={themeError}
        onSubmit={handleThemeSubmit}
        onBack={() => setStage('result')}
      />
    )
  }

  if (stage === 'editing' && result) {
    return (
      <EditScreen
        song={result.song}
        originalText={originalText}
        initialLines={result.rewrittenByLineId}
        skeletonByLineId={result.skeletonByLineId}
        onDone={handleEditDone}
      />
    )
  }

  if (stage === 'result' && result) {
    return (
      <ResultScreen
        song={result.song}
        rewrittenByLineId={result.rewrittenByLineId}
        analysisLabel={displayText.label}
        analysisText={displayText.text}
        themes={result.themes}
        onNuovoTesto={handleNuovoTesto}
        onModifica={() => setStage('editing')}
        onRiscriviTema={() => setStage('theme')}
      />
    )
  }

  return <InputScreen onElabora={handleElabora} errorMessage={inputError} />
}

export default App
