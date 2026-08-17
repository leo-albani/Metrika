import type { IncomingMessage, ServerResponse } from 'node:http'
import type { Plugin, ViteDevServer } from 'vite'

async function readBody(req: IncomingMessage): Promise<Buffer> {
  const chunks: Buffer[] = []
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk))
  }
  return Buffer.concat(chunks)
}

function toWebRequest(req: IncomingMessage, body: Buffer): Request {
  const url = `http://${req.headers.host ?? 'localhost'}${req.url}`
  const headers = new Headers()
  for (const [key, value] of Object.entries(req.headers)) {
    if (typeof value === 'string') headers.set(key, value)
    else if (Array.isArray(value)) headers.set(key, value.join(', '))
  }
  const hasBody = req.method !== 'GET' && req.method !== 'HEAD'
  return new Request(url, { method: req.method, headers, body: hasBody ? body : undefined })
}

async function sendWebResponse(res: ServerResponse, webRes: Response) {
  res.statusCode = webRes.status
  webRes.headers.forEach((value, key) => res.setHeader(key, value))
  res.end(Buffer.from(await webRes.arrayBuffer()))
}

/** In dev, Vite non conosce la convenzione /api di Vercel: questo middleware carica gli handler
 * in api/*.ts tramite ssrLoadModule (TS + risoluzione moduli coerenti col resto del progetto) e li
 * espone sulle stesse route che userebbe Vercel in produzione. */
export function apiDevMiddleware(): Plugin {
  return {
    name: 'metrika-api-dev-middleware',
    configureServer(server: ViteDevServer) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith('/api/')) {
          next()
          return
        }

        const routeName = req.url.slice('/api/'.length).split('?')[0]
        const modulePath = `/api/${routeName}.ts`

        try {
          const mod = await server.ssrLoadModule(modulePath)
          const handler = mod.default as (request: Request) => Promise<Response>
          const body = await readBody(req)
          const webResponse = await handler(toWebRequest(req, body))
          await sendWebResponse(res, webResponse)
        } catch (error) {
          res.statusCode = 500
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ error: error instanceof Error ? error.message : 'Errore sconosciuto' }))
        }
      })
    },
  }
}
