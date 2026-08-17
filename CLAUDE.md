# Istruzioni progetto — Metrika
App PWA per convertire testi "fake English" (parole inglesi esistenti ma senza senso compiuto, 
usate solo per metrica/sonorità) in testi con senso compiuto, mantenendo ESATTAMENTE la stessa 
metrica (sillabe + accenti) e lo schema di rime originale.

## 1. Obiettivo
L'utente scrive canzoni partendo da un "fake English" (parole reali ma frasi senza senso) 
L'app deve prendere questo testo e riscriverlo riga per riga con senso compiuto, rispettando:
1. Numero di sillabe identico per ogni riga
2. Pattern di accenti tonici identico (dove cadono gli accenti forti)
3. Schema di rime identico (le righe che rimavano nell'originale devono rimare anche nella riscrittura)
4. Sonorità complessiva simile dove possibile (non vincolante come i primi 3 punti)

Input: testo completo della canzone (con marcatori di sezione tipo [Verse 1], [Chorus], note 
strumentali tra parentesi quadre da ignorare/preservare senza riscriverle).
Output: stesso testo, stessa struttura, righe liriche riscritte con senso compiuto.

## 2. Pipeline tecnica

### 2a. Parsing input
- Dividere il testo in righe
- Riconoscere e preservare invariate le righe tra [ ] che sono didascalie strumentali/vocali 
  (es. [male vocals], [piano fades out]) — NON sono righe da riscrivere
- Riconoscere i marcatori di sezione ([Verse 1], [Chorus], [Outro], ecc.) per mantenere la struttura

### 2b. Analisi metrica (calcolo, non AI)
Per ogni riga lirica (non le didascalie):
- Tokenizzare in parole
- Per ogni parola, recuperare sillabe + posizione accento tonico da un dizionario di pronuncia 
  inglese (CMU Pronouncing Dictionary — circa 130k parole, usabile lato server/client)
- Per parole OOV, fallback algoritmico di sillabazione (conteggio vocali/dittonghi) + euristica accento
- Costruire per ogni riga uno "scheletro metrico": conteggio sillabe totale + sequenza accenti 
  forti/deboli (es. "8 sillabe, accenti su 2-4-6-8")

### 2c. Analisi rime (calcolo, non AI)
- Per ogni riga, estrarre il suono finale (ultima vocale accentata + coda consonantica, ARPAbet)
- Raggruppare le righe che condividono lo stesso suono finale in "gruppi di rima" (rilevamento 
  automatico confrontando suoni finali tra righe vicine nella stessa strofa/ritornello)
- Taggare ogni riga con: gruppo di rima + suono finale target del gruppo

### 2d. Flusso conversazionale e generazione con Gemini (con verifica e retry)

L'elaborazione NON è un output statico singolo: è un flusso iterativo in cui l'utente può 
rielaborare o modificare il risultato più volte.

**Generazione per gruppo di rima (dettaglio tecnico, usato in ogni rielaborazione totale)**
Per ogni gruppo di righe che rimano tra loro (elaborare gruppo per gruppo, non riga isolata, 
per coerenza delle rime):
- Prompt a Gemini con: testo fake English delle righe del gruppo, contesto dell'intera canzone 
  (incluso tema richiesto se presente, vedi sotto), scheletro metrico di ogni riga, suono finale 
  richiesto per la rima
- Una sola versione riscritta per riga (non alternative multiple)
- Verifica automatica lato codice (non fidarsi del giudizio di Gemini): ricalcolare sillabe/accenti/
  rima della riga generata con lo stesso dizionario usato in analisi, confrontare con lo scheletro
- Se non corrisponde: rigenerare con prompt di correzione mirato (max 3 tentativi)
- Dopo 3 tentativi senza convergenza: tenere il miglior risultato, marcarlo "da rivedere a mano" 
  (evidenziato nell'UI)

**Passo 1 — Prima elaborazione** (dopo click su "Elabora")
- Si genera la riscrittura completa (per gruppi di rima, come sopra) usando come unico vincolo 
  tematico il "senso compiuto" (nessun tema imposto: Gemini è libero di interpretare cosa suggerisce 
  il fake English originale)
- Nella stessa fase, Gemini produce anche (una chiamata unica sull'intero testo, non per gruppo):
  1. un **parere/analisi in italiano** su cosa la canzone sembra voler significare e su che basi 
     (sonorità, parole ricorrenti, struttura) — mostrato all'utente insieme al risultato
  2. 3-4 **temi alternativi** coerenti con la metrica/sonorità originale, pronti da proporre subito 
     se l'utente vuole cambiare tema (evita una chiamata aggiuntiva in quel momento)

**Passo 2 — Schermata risultato**
Mostra: testo riscritto sezione per sezione + il parere/analisi di Gemini. Due azioni disponibili:
- **"Modifica"** → passo 4
- **"Riscrivi con altro tema"** → passo 3

**Passo 3 — Cambio tema**
- Propone i 3-4 temi generati al passo 1 come chip selezionabili, oppure un campo libero dove 
  l'utente scrive il tema che vuole
- Si rielabora l'INTERO testo con lo stesso scheletro metrico/rime originale ma nuovo vincolo 
  tematico (stesso meccanismo di generazione per gruppo + verifica/retry del passo precedente, 
  col tema incluso nel prompt di ogni gruppo)
- Dopo la rielaborazione, Gemini spiega brevemente in italiano cosa ha cambiato rispetto alla 
  versione precedente (una chiamata unica sull'intero nuovo testo)
- Si torna al passo 2 (loop: si può cambiare tema più volte, o passare a "Modifica")

**Passo 4 — Modifica interattiva riga per riga**
Per ogni riga lirica (non le didascalie) l'utente può:
- modificarla manualmente scrivendo il testo direttamente (editing inline) — non passa da 
  verifica automatica Gemini (è l'utente il giudice), ma lo scheletro viene ricalcolato e mostrato 
  come feedback (es. "9/8 sillabe" se non coincide) senza bloccare
- oppure chiedere una riscrittura mirata di quella singola riga con un mini-prompt libero 
  (es. "rendila più malinconica", "usa la parola notte") — passa dalla stessa verifica automatica 
  e retry (max 3 tentativi) della generazione a gruppi, mantenendo lo stesso scheletro metrico e 
  suono di rima target di quella riga

**Chiave API**
La chiave GEMINI_API_KEY verrà impostata come variabile d'ambiente su Vercel in produzione; 
in locale usa un .env non committato (aggiungilo a .gitignore)

### 2e. Gestione timeout Vercel
Se la canzone ha molti gruppi di rima, dividere le chiamate a Gemini in batch paralleli per gruppo 
invece di una chiamata sequenziale unica, per stare sotto il limite di timeout delle funzioni Vercel.

## 3. Interfaccia utente ed estetica
- Schermata 1 — Input: textarea a schermo intero per incollare il testo completo della canzone → 
  bottone "Elabora" ben visibile
- Schermata 2 — Risultato: testo riscritto mostrato sezione per sezione (righe "da rivedere a 
  mano" evidenziate), sotto/accanto il parere di Gemini sul significato della canzone; due bottoni 
  azione ben visibili: "Modifica" e "Riscrivi con altro tema"; bottone "Copia tutto" / "Esporta 
  testo finale" sempre disponibile da questa schermata
- Schermata 2b — Cambio tema: chip con i temi alternativi proposti + campo libero per un tema 
  scritto dall'utente; dopo la rielaborazione torna alla Schermata 2 mostrando anche la breve 
  spiegazione di cosa è cambiato
- Schermata 3 — Modifica interattiva: vista riga per riga, ogni riga lirica ha la riga originale 
  fake English come riferimento, il testo riscritto editabile inline, e un'affordance per il 
  mini-prompt di riscrittura mirata di quella riga (con relativo stato di caricamento/verifica)
- Nessun caricamento audio: solo testo in input e output
- Stile visivo: tema scuro, full-screen, ispirato a Ultimate Guitar ma con un'estetica più moderna 
  e pulita — tipografia curata (font monospace o semi-condensed per i testi delle canzoni, leggibile 
  su schermi piccoli), contrasto alto tra sfondo e testo, accenti di colore misurati (non sfondo nero 
  piatto: usa toni scuri con leggera profondità, es. grigio-blu scurissimo), buona spaziatura tra le 
  righe del testo per favorire la lettura in stile "libretto/testo canzone", nessun elemento decorativo 
  superfluo. Responsive e ottimizzata per l'uso da telefono in verticale.

## 4. PWA — icona e installabilità
Deve essere una PWA correttamente installabile da Chrome (Android) e Safari (iOS):
- manifest.webmanifest con nome "Metrika", colori coerenti col tema scuro, icone 192x192 e 512x512, 
  display "standalone"
- Service worker con cache offline per gli asset statici realmente presenti
- Link icone in index.html (favicon + apple-touch-icon)
- Icona: disegnala tu come SVG (poi esportala/rasterizzala nelle dimensioni richieste) — una "M" 
  stilizzata con un riferimento musicale integrato nel design (es. l'asta della M che si trasforma 
  in una nota musicale, o un piccolo simbolo di onda sonora/equalizzatore incorporato nella lettera), 
  colori coerenti col tema scuro dell'app (es. sfondo scuro, M in un colore accento vivace). Nessun 
  problema di corruzione file binari in questo ambiente, quindi puoi salvare i PNG direttamente nel repo.

## 5. Note aperte (non bloccanti per la prima versione)
- In futuro: direzione Fake Italian → Italiano con senso (sillabazione italiana algoritmica, 
  niente dizionario di pronuncia perché l'italiano è fonetico)
- In futuro: eventuale storico/account, per ora resta un tool senza login

## 6. Regole di lavoro con Claude Code
- Non fare commit o push su GitHub finché non richiesto esplicitamente dall'utente — ogni volta 
  va prima rivisto il codice.
