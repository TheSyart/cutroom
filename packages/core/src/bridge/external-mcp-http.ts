import { createHash, randomUUID } from 'node:crypto'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { Server } from '@modelcontextprotocol/sdk/server/index.js'
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js'
import {
  CallToolRequestSchema,
  GetPromptRequestSchema,
  isInitializeRequest,
  ListPromptsRequestSchema,
  ListResourcesRequestSchema,
  ListResourceTemplatesRequestSchema,
  ListToolsRequestSchema,
  ReadResourceRequestSchema,
} from '@modelcontextprotocol/sdk/types.js'
import { ExternalMcpSession } from './external-mcp-session'
import type { CutroomMcpHostDelegate } from './cutroom-mcp-contract'

type Connection = {
  principal: string
  handle(
    req: IncomingMessage,
    res: ServerResponse,
    body?: unknown,
  ): Promise<void>
  close(): Promise<void>
}
function error(
  res: ServerResponse,
  status: number,
  code: number,
  message: string,
) {
  res
    .writeHead(status, { 'content-type': 'application/json' })
    .end(JSON.stringify({ jsonrpc: '2.0', id: null, error: { code, message } }))
}
function label(value: string | undefined) {
  return (
    value
      ?.replace(/[\p{Cc}\p{Cf}]/gu, '')
      .trim()
      .slice(0, 80) || 'unknown'
  )
}
export class ExternalMcpHttp {
  private readonly connections = new Map<string, Connection>()
  constructor(private readonly delegate: CutroomMcpHostDelegate) {}
  async handle(
    req: IncomingMessage,
    res: ServerResponse,
    token: string,
    body?: unknown,
  ) {
    const principal = createHash('sha256').update(token).digest('hex')
    const sessionId = req.headers['mcp-session-id']
    if (sessionId !== undefined) {
      const found =
        typeof sessionId === 'string'
          ? this.connections.get(sessionId)
          : undefined
      if (!found || found.principal !== principal)
        return error(res, 404, -32001, 'Unknown MCP session')
      await found.handle(req, res, body)
      return
    }
    if (req.method !== 'POST' || !isInitializeRequest(body))
      return error(res, 400, -32000, 'Initialize the MCP session first')
    const server = new Server(
      { name: 'cutroom', version: '0.2.1' },
      { capabilities: { tools: {}, resources: {}, prompts: {} } },
    )
    const session = new ExternalMcpSession(
      this.delegate,
      this.delegate.externalProjects,
      principal.slice(0, 16),
      () => {
        const info = server.getClientVersion()
        return { name: label(info?.name), version: label(info?.version) }
      },
    )
    let idle: NodeJS.Timeout | undefined
    let inFlight = 0
    const requests = new Map<
      string | number,
      { controller: AbortController; res: ServerResponse; done: Promise<void> }
    >()
    const requestSignal = (id: string | number, signal: AbortSignal) => {
      const pending = requests.get(id)
      return pending
        ? AbortSignal.any([signal, pending.controller.signal])
        : signal
    }
    async function endRequests() {
      clearTimeout(idle)
      session.closed.abort()
      const pending = [...requests.values()].filter(
        ({ res }) => !res.writableEnded && !res.destroyed,
      )
      if (!pending.length) return
      // The SDK drops pending JSON response channels on DELETE. Let cancelled
      // tool handlers flush their responses before that channel is discarded.
      let deadline: NodeJS.Timeout | undefined
      await Promise.race([
        Promise.all(pending.map((r) => r.done)),
        new Promise<void>((resolve) => {
          deadline = setTimeout(resolve, 1500).unref()
        }),
      ])
      clearTimeout(deadline)
      for (const { res } of pending) if (!res.writableEnded) res.destroy()
    }
    const transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: () => randomUUID(),
      enableJsonResponse: true,
      onsessioninitialized: (id) => {
        this.connections.set(id, connection)
      },
      onsessionclosed: async (id) => {
        this.connections.delete(id)
        await endRequests()
      },
    })
    const connection: Connection = {
      principal,
      async handle(req, res, body) {
        const id =
          body && typeof body === 'object' && 'id' in body ? body.id : undefined
        const requestId =
          typeof id === 'number' || typeof id === 'string' ? id : undefined
        if (requestId !== undefined) {
          if (requests.has(requestId))
            return error(res, 400, -32600, 'Request id is already active')
          const controller = new AbortController()
          const done = new Promise<void>((resolve) => {
            res.once('finish', resolve)
            res.once('close', () => {
              if (!res.writableEnded) controller.abort()
              resolve()
            })
          })
          requests.set(requestId, { controller, res, done })
        }
        clearTimeout(idle)
        inFlight++
        try {
          await transport.handleRequest(req, res, body)
        } finally {
          if (requestId !== undefined) requests.delete(requestId)
          inFlight--
          if (
            !inFlight &&
            transport.sessionId &&
            !session.closed.signal.aborted
          )
            idle = setTimeout(
              () => {
                void connection.close()
              },
              60 * 60 * 1000,
            ).unref()
        }
      },
      close: async () => {
        clearTimeout(idle)
        if (transport.sessionId) this.connections.delete(transport.sessionId)
        await endRequests()
        await server.close()
      },
    }
    server.setRequestHandler(ListToolsRequestSchema, () => session.listTools())
    server.setRequestHandler(
      CallToolRequestSchema,
      ({ params }, { signal, requestId }) =>
        session.call(
          params.name,
          params.arguments ?? {},
          requestSignal(requestId, signal),
          params._meta?.['cutroom/operationId'],
        ),
    )
    server.setRequestHandler(ListResourceTemplatesRequestSchema, () => ({
      resourceTemplates: [],
    }))
    server.setRequestHandler(ListResourcesRequestSchema, () =>
      session.listResources(),
    )
    server.setRequestHandler(
      ReadResourceRequestSchema,
      ({ params }, { signal }) => session.readResource(params.uri, signal),
    )
    server.setRequestHandler(ListPromptsRequestSchema, () =>
      session.listPrompts(),
    )
    server.setRequestHandler(GetPromptRequestSchema, ({ params }, { signal }) =>
      session.prompt(params.name, params.arguments ?? {}, signal),
    )
    try {
      await session.bindDefault(this.delegate.resolveSessionId())
      await server.connect(transport)
      await connection.handle(req, res, body)
    } finally {
      if (!transport.sessionId) await connection.close()
    }
  }
  async close() {
    await Promise.allSettled(
      [...this.connections.values()].map((c) => c.close()),
    )
    this.connections.clear()
  }
}
