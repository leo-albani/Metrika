const API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models'

export interface JsonSchema {
  type: string
  properties?: Record<string, JsonSchema>
  items?: JsonSchema
  enum?: string[]
  required?: string[]
  description?: string
}

interface GenerateJsonOptions {
  systemInstruction?: string
  schema: JsonSchema
  temperature?: number
}

function getApiKey(): string {
  const key = process.env.GEMINI_API_KEY
  if (!key) throw new Error('GEMINI_API_KEY non impostata')
  return key
}

function getModel(): string {
  return process.env.GEMINI_MODEL || 'gemini-flash-latest'
}

/** Chiama Gemini chiedendo output JSON conforme allo schema fornito (structured output). */
export async function generateJson<T>(prompt: string, options: GenerateJsonOptions): Promise<T> {
  const model = getModel()
  const url = `${API_BASE}/${model}:generateContent?key=${getApiKey()}`

  const body = {
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    ...(options.systemInstruction
      ? { systemInstruction: { role: 'system', parts: [{ text: options.systemInstruction }] } }
      : {}),
    generationConfig: {
      temperature: options.temperature ?? 0.9,
      responseMimeType: 'application/json',
      responseSchema: options.schema,
    },
  }

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })

  if (!res.ok) {
    const errText = await res.text().catch(() => '')
    throw new Error(`Gemini API error ${res.status}: ${errText}`)
  }

  interface GeminiResponse {
    candidates?: { content?: { parts?: { text?: string }[] } }[]
  }

  const data = (await res.json()) as GeminiResponse
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text
  if (typeof text !== 'string') {
    throw new Error('Risposta Gemini priva di contenuto testuale')
  }

  try {
    return JSON.parse(text) as T
  } catch {
    throw new Error(`Risposta Gemini non è JSON valido: ${text.slice(0, 200)}`)
  }
}
