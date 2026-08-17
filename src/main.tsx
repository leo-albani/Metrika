import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { setDictLoader } from './lib/metrics/dictionary.ts'

setDictLoader(() => fetch('/data/cmudict.json').then((res) => res.json()))

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
