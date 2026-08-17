import { useState } from 'react'

const PLACEHOLDER = `Incolla qui il testo completo della canzone in fake English.

Esempio:

[Verse 1]
Sora nite bendo klai una
Monta lush degree replai

[Chorus]
Vora shine amenta so
(strumentale)

[male vocals]`

interface InputScreenProps {
  onElabora: (lyrics: string) => void
  errorMessage: string | null
}

function InputScreen({ onElabora, errorMessage }: InputScreenProps) {
  const [lyrics, setLyrics] = useState('')
  const isEmpty = lyrics.trim().length === 0

  return (
    <div className="app">
      <header className="app-header">
        <img src="/pwa-192x192.png" alt="" className="app-logo" />
        <div>
          <p className="app-title">Metrika</p>
          <p className="app-tagline">Da fake English a testo con senso, stessa metrica</p>
        </div>
      </header>

      <main className="app-main">
        <textarea
          className="lyrics-input"
          value={lyrics}
          onChange={(e) => setLyrics(e.target.value)}
          placeholder={PLACEHOLDER}
          spellCheck={false}
          autoFocus
        />
      </main>

      <footer className="app-footer">
        <div className="footer-meta">
          <span>{lyrics.split('\n').filter((l) => l.trim()).length} righe</span>
          {errorMessage && <span className="footer-error">{errorMessage}</span>}
        </div>
        <button
          type="button"
          className="submit-button"
          onClick={() => onElabora(lyrics)}
          disabled={isEmpty}
        >
          Elabora
        </button>
      </footer>
    </div>
  )
}

export default InputScreen
