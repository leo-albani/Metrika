/**
 * Parole monosillabiche tipicamente deboli in una frase inglese (articoli, pronomi, preposizioni,
 * congiunzioni, ausiliari/modali). Il CMU dict marca ogni monosillabo isolato come accentato "1"
 * per convenzione lessicale, ma a livello di frase queste parole normalmente non portano l'accento
 * ritmico — usate come euristica per rendere lo scheletro metrico utile a livello di riga.
 */
export const FUNCTION_WORDS = new Set([
  // articoli
  'a', 'an', 'the',
  // pronomi
  'i', 'you', 'he', 'she', 'it', 'we', 'they', 'me', 'him', 'her', 'us', 'them',
  'my', 'your', 'his', 'its', 'our', 'their', 'mine', 'yours', 'ours', 'theirs',
  // preposizioni
  'in', 'on', 'at', 'by', 'for', 'with', 'to', 'of', 'from', 'as', 'into', 'onto',
  'upon', 'over', 'under', 'about',
  // congiunzioni / subordinatori
  'and', 'but', 'or', 'nor', 'so', 'yet', 'if', 'when', 'that', 'because', 'while',
  'though', 'than', 'as',
  // ausiliari / modali
  'am', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
  'do', 'does', 'did', 'have', 'has', 'had',
  'will', 'would', 'shall', 'should', 'can', 'could', 'may', 'might', 'must',
  // negazione
  'not',
])

export function isFunctionWord(word: string): boolean {
  return FUNCTION_WORDS.has(word.toLowerCase())
}
