export interface DictEntry {
  syllables: number
  stress: string
  rhyme: string
}

type PackedDict = Record<string, string>
type DictLoader = () => Promise<PackedDict>

let loader: DictLoader | null = null
let dictPromise: Promise<PackedDict> | null = null

/** Il core resta agnostico rispetto all'ambiente: client e server registrano ciascuno la propria
 * strategia di caricamento (fetch nel browser, filesystem/fetch interno lato Vercel). */
export function setDictLoader(fn: DictLoader): void {
  loader = fn
  dictPromise = null
}

function loadDict(): Promise<PackedDict> {
  if (!loader) {
    throw new Error('Dictionary loader non impostato: chiamare setDictLoader() prima di lookupWord()')
  }
  if (!dictPromise) {
    dictPromise = loader()
  }
  return dictPromise
}

/** Strip leading/trailing punctuation, keep internal letters and apostrophes, lowercase. */
export function normalizeWord(word: string): string {
  return word.toLowerCase().replace(/^[^a-z']+|[^a-z']+$/g, '')
}

export async function lookupWord(normalizedWord: string): Promise<DictEntry | null> {
  if (!normalizedWord) return null
  const dict = await loadDict()
  const packed = dict[normalizedWord]
  if (!packed) return null
  const [syllables, stress, rhyme] = packed.split(':')
  return { syllables: Number(syllables), stress, rhyme }
}
