import type { JsonSchema } from './geminiClient'

export const LINES_SCHEMA: JsonSchema = {
  type: 'object',
  properties: {
    lines: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          lineId: { type: 'string' },
          text: { type: 'string' },
        },
        required: ['lineId', 'text'],
      },
    },
  },
  required: ['lines'],
}

export const ANALYZE_SCHEMA: JsonSchema = {
  type: 'object',
  properties: {
    analysis: { type: 'string' },
    themes: { type: 'array', items: { type: 'string' } },
  },
  required: ['analysis', 'themes'],
}

export const EXPLAIN_SCHEMA: JsonSchema = {
  type: 'object',
  properties: {
    explanation: { type: 'string' },
  },
  required: ['explanation'],
}
