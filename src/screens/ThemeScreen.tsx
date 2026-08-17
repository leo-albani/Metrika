import { useState } from 'react'

interface ThemeScreenProps {
  suggestedThemes: string[]
  errorMessage: string | null
  onSubmit: (theme: string) => void
  onBack: () => void
}

function ThemeScreen({ suggestedThemes, errorMessage, onSubmit, onBack }: ThemeScreenProps) {
  const [selected, setSelected] = useState<string | null>(null)
  const [customTheme, setCustomTheme] = useState('')

  const activeTheme = customTheme.trim() || selected
  const canSubmit = Boolean(activeTheme)

  return (
    <div className="app">
      <header className="app-header">
        <img src="/pwa-192x192.png" alt="" className="app-logo" />
        <div>
          <p className="app-title">Metrika</p>
          <button type="button" className="link-button" onClick={onBack}>
            ← Indietro
          </button>
        </div>
      </header>

      <main className="result-main">
        <p className="theme-intro">Scegli uno dei temi proposti, oppure scrivi il tuo. Metrica e rime restano invariate.</p>

        {suggestedThemes.length > 0 && (
          <div className="theme-select-list">
            {suggestedThemes.map((theme) => (
              <button
                key={theme}
                type="button"
                className={`theme-select-chip${selected === theme ? ' selected' : ''}`}
                onClick={() => {
                  setSelected(theme)
                  setCustomTheme('')
                }}
              >
                {theme}
              </button>
            ))}
          </div>
        )}

        <p className="theme-or">oppure</p>

        <textarea
          className="theme-input"
          placeholder="Scrivi tu il tema della canzone..."
          value={customTheme}
          onChange={(e) => {
            setCustomTheme(e.target.value)
            setSelected(null)
          }}
          rows={3}
        />

        {errorMessage && <p className="footer-error theme-error">{errorMessage}</p>}
      </main>

      <footer className="app-footer">
        <button
          type="button"
          className="submit-button"
          disabled={!canSubmit}
          onClick={() => activeTheme && onSubmit(activeTheme)}
        >
          Riscrivi
        </button>
      </footer>
    </div>
  )
}

export default ThemeScreen
