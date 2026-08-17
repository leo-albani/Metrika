import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { setDictLoader } from '../../src/lib/metrics/dictionary'

/**
 * In produzione su Vercel legge il dizionario via HTTP dallo stesso deployment (public/ è servito
 * come asset statico indipendentemente da come viene bundlata la function): evita di dipendere dal
 * file tracing della function per un asset da ~3.6MB. In locale (nessun VERCEL_URL) legge da disco,
 * affidabile perché l'intero repo è presente.
 */
setDictLoader(async () => {
  if (process.env.VERCEL_URL) {
    const res = await fetch(`https://${process.env.VERCEL_URL}/data/cmudict.json`)
    return res.json()
  }
  const path = fileURLToPath(new URL('../../public/data/cmudict.json', import.meta.url))
  const content = await readFile(path, 'utf-8')
  return JSON.parse(content)
})
