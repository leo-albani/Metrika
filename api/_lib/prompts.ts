import type { GroupLineInput } from './types'

function describeSkeleton(skeleton: GroupLineInput['skeleton']): string {
  const stressReadable = skeleton.stressPattern
    .split('')
    .map((d) => (d === '1' ? 'FORTE' : d === '2' ? 'medio' : 'debole'))
    .join('-')
  return `${skeleton.syllableCount} sillabe totali, pattern accenti sillaba per sillaba: ${stressReadable}`
}

function formatLinesBlock(lines: GroupLineInput[]): string {
  const isGroup = lines.length > 1
  return lines
    .map((l, i) => {
      const rhymeNote = isGroup
        ? ` — deve fare rima con le altre righe del gruppo (suono finale target: ${l.skeleton.rhymeKey})`
        : ` — deve terminare con lo stesso suono finale dell'originale (suono target: ${l.skeleton.rhymeKey}), per mantenere la sonorità della riga anche senza altre righe con cui rimare`
      return `${i + 1}. [id=${l.lineId}] "${l.fakeText}" → ${describeSkeleton(l.skeleton)}${rhymeNote}`
    })
    .join('\n')
}

interface GroupPromptInput {
  songContext: string
  sectionLabel: string | null
  theme?: string
  lines: GroupLineInput[]
}

export function buildGroupPrompt(input: GroupPromptInput): string {
  const isGroup = input.lines.length > 1
  const themeInstruction = input.theme
    ? `Il nuovo testo deve parlare di: "${input.theme}". Reinterpreta liberamente il significato per adattarlo a questo tema, mantenendo però ESATTAMENTE la metrica e le rime richieste.`
    : `Interpreta liberamente cosa il testo originale (in "fake English": parole inglesi reali ma disposte senza senso compiuto) sembra voler comunicare tramite la sua sonorità, e scrivi un testo con senso compiuto coerente con quell'atmosfera.`

  return `Sei un paroliere esperto in lingua inglese. Il tuo compito è riscrivere alcune righe di una canzone con un testo che abbia senso compiuto, mantenendo ESATTAMENTE la metrica originale.

CONTESTO INTERO DELLA CANZONE (fake English, solo per capire atmosfera e struttura):
"""
${input.songContext}
"""

${themeInstruction}

Righe da riscrivere (sezione "${input.sectionLabel ?? 'senza nome'}", ${isGroup ? 'rimano tra loro' : 'riga isolata: nessun\'altra riga rima con questa, ma il suo suono finale va comunque preservato'}):
${formatLinesBlock(input.lines)}

VINCOLI OBBLIGATORI per ciascuna riga (non negoziabili):
- Numero di sillabe ESATTAMENTE come indicato
- Pattern di accenti tonici ESATTAMENTE come indicato (FORTE = sillaba accentata, debole = non accentata, medio = accento secondario)
- Suono finale ESATTAMENTE come indicato per ciascuna riga (${isGroup ? 'tutte le righe elencate devono fare rima tra loro' : 'anche se non c\'è nessun\'altra riga con cui rimare, il suono finale originale va mantenuto, non sostituito con una parola dal suono diverso'})
- Il testo della riga deve avere senso compiuto in inglese
- Scrivi SOLO il testo riscritto in inglese, senza spiegazioni o traduzioni

Rispondi in JSON con un array "lines", un elemento per ogni riga richiesta, con "lineId" e "text" (il testo riscritto).`
}

export function buildCorrectionPrompt(
  input: GroupPromptInput,
  previousCandidates: Record<string, string>,
  issuesByLine: Record<string, string[]>,
): string {
  const retryBlock = input.lines
    .map((l) => {
      const prev = previousCandidates[l.lineId] ?? '(nessuna risposta valida)'
      const issues = issuesByLine[l.lineId]?.join('; ') || 'non conforme ai vincoli'
      return `[id=${l.lineId}] originale fake English: "${l.fakeText}"
  Vincoli: ${describeSkeleton(l.skeleton)}, suono finale target: ${l.skeleton.rhymeKey}
  Tentativo precedente: "${prev}"
  Problema da correggere: ${issues}`
    })
    .join('\n\n')

  return `Il tentativo precedente per queste righe non rispettava i vincoli metrici richiesti. Correggi SOLO i problemi indicati, mantenendo il senso compiuto in inglese${input.theme ? ` e il tema "${input.theme}"` : ''}.

${retryBlock}

Rispondi di nuovo in JSON con un array "lines" (lineId, text) con le versioni corrette.`
}

export function buildAnalyzePrompt(originalText: string, rewrittenText: string): string {
  return `L'autore ha scritto un testo in "fake English": parole inglesi reali ma disposte senza un significato compiuto, usate solo per provare metrica e sonorità prima di scrivere il testo definitivo. Quel testo è stato poi riscritto (stessa metrica, stesse rime) per avere senso compiuto.

TESTO ORIGINALE (fake English):
"""
${originalText}
"""

TESTO RISCRITTO (il risultato finale mostrato all'autore):
"""
${rewrittenText}
"""

Scrivi un'analisi in italiano (5-7 frasi) strutturata così:
1. Accenna brevemente a cosa suggeriva la sonorità/atmosfera del testo originale fake English (parole ricorrenti, sensazione generale) — una o due frasi, non di più.
2. Spiega chiaramente DI COSA PARLA il testo riscritto: che storia racconta o quali temi tratta, come si sviluppano tra strofe e ritornello, e come è arrivato a quell'interpretazione partendo dalla sonorità originale. Questa è la parte più importante: sii specifico e riferisciti a immagini o parole chiave effettivamente presenti nel testo riscritto, non restare generico.

Poi proponi 3-4 temi alternativi (brevi, in italiano) coerenti con la metrica e la sonorità originali, utili se l'autore vorrà riscrivere la canzone su un tema diverso da quello ottenuto ora.

Rispondi in JSON con "analysis" (stringa, 5-7 frasi in italiano) e "themes" (array di 3-4 stringhe brevi in italiano).`
}

export function buildExplainChangesPrompt(previousText: string, newText: string, theme: string): string {
  return `Confronta queste due versioni di un testo di canzone in inglese. La seconda è stata riscritta per adattarsi al tema "${theme}", mantenendo la stessa metrica e le stesse rime della prima.

VERSIONE PRECEDENTE:
"""
${previousText}
"""

NUOVA VERSIONE:
"""
${newText}
"""

Scrivi una spiegazione in italiano (4-6 frasi) strutturata così:
1. Cosa è cambiato rispetto alla versione precedente dal punto di vista del contenuto e del significato (1-2 frasi).
2. Di cosa parla ORA il nuovo testo: che storia racconta o quali temi tratta il tema "${theme}" così come è stato sviluppato, riferendoti a immagini o parole chiave effettivamente presenti nella nuova versione.

Rispondi in JSON con "explanation" (stringa in italiano).`
}

export function buildLineRewritePrompt(input: {
  songContext: string
  fakeText: string
  currentText: string
  skeleton: GroupLineInput['skeleton']
  instruction: string
  previousAttempt?: string
  previousIssues?: string[]
}): string {
  const enforceRhyme = Boolean(input.skeleton.rhymeKey)
  const retryNote =
    input.previousAttempt && input.previousIssues?.length
      ? `\nATTENZIONE: un tentativo precedente ("${input.previousAttempt}") non rispettava i vincoli: ${input.previousIssues.join('; ')}. Correggi questo.\n`
      : ''

  return `Sei un paroliere esperto in lingua inglese. Riscrivi UNA riga di una canzone seguendo questa istruzione dell'autore: "${input.instruction}"

CONTESTO CANZONE (per coerenza):
"""
${input.songContext}
"""

Riga originale fake English: "${input.fakeText}"
Versione attuale riscritta: "${input.currentText}"
${retryNote}
VINCOLI OBBLIGATORI per la nuova versione:
- ${describeSkeleton(input.skeleton)}
${enforceRhyme ? `- Suono finale target (deve fare rima con le altre righe del suo gruppo): ${input.skeleton.rhymeKey}\n` : ''}- Il testo deve avere senso compiuto in inglese e seguire l'istruzione dell'autore

Rispondi in JSON con un array "lines" con un solo elemento: {"lineId": "${input.skeleton.lineId}", "text": "..."}.`
}
