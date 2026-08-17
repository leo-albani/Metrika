import { dictionary } from 'cmu-pronouncing-dictionary'
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const VOWEL_RE = /^[A-Z]+([012])$/

function parseEntry(arpabet) {
  const clean = arpabet.split('#')[0].trim()
  const phonemes = clean.split(/\s+/)

  const stressDigits = []
  let lastPrimaryIdx = -1
  let lastVowelIdx = -1

  phonemes.forEach((p, i) => {
    const m = p.match(VOWEL_RE)
    if (m) {
      stressDigits.push(m[1])
      lastVowelIdx = i
      if (m[1] === '1') lastPrimaryIdx = i
    }
  })

  if (lastVowelIdx === -1) return null

  const rhymeStartIdx = lastPrimaryIdx >= 0 ? lastPrimaryIdx : lastVowelIdx
  const rhyme = phonemes
    .slice(rhymeStartIdx)
    .map((p) => p.replace(/[012]$/, ''))
    .join('-')

  return {
    syllables: stressDigits.length,
    stress: stressDigits.join(''),
    rhyme,
  }
}

const out = {}
let skipped = 0

for (const [word, arpabet] of Object.entries(dictionary)) {
  if (word.includes('(')) continue // alternate-pronunciation variants, e.g. "aalborg(2)"
  const parsed = parseEntry(arpabet)
  if (!parsed) {
    skipped += 1
    continue
  }
  out[word] = `${parsed.syllables}:${parsed.stress}:${parsed.rhyme}`
}

const outPath = fileURLToPath(new URL('../public/data/cmudict.json', import.meta.url))
writeFileSync(outPath, JSON.stringify(out))

console.log(`wrote ${Object.keys(out).length} entries (${skipped} skipped) to ${outPath}`)
