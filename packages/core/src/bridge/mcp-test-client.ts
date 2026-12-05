import { spawn } from 'node:child_process'
import { createInterface } from 'node:readline'

export function mcpTestClient(launcher: string, launcherArgs: string[] = []) {
  const child = spawn(launcher, launcherArgs, {
    stdio: ['pipe', 'pipe', 'inherit'],
  })
  const lines = createInterface({ input: child.stdout })
  const pending = new Map<number, (reply: any) => void>()
  lines.on('line', (line) => {
    const reply = JSON.parse(line)
    pending.get(reply.id)?.(reply.result ?? reply.error)
    pending.delete(reply.id)
  })
  const send = (msg: object) =>
    child.stdin.write(JSON.stringify({ jsonrpc: '2.0', ...msg }) + '\n')
  const request = (
    id: number,
    method: string,
    params?: Record<string, unknown>,
  ) =>
    new Promise<any>((resolve, reject) => {
      pending.set(id, resolve)
      if (!child.stdin.writable)
        return reject(new Error('MCP test client closed'))
      send({ id, method, params })
    })
  const ready = request(-1, 'initialize', {
    protocolVersion: '2025-11-25',
    capabilities: {},
    clientInfo: { name: 'test-client', version: '1' },
  }).then(() => send({ method: 'notifications/initialized' }))
  const rpc = async (
    id: number,
    method: string,
    params?: Record<string, unknown>,
  ) => {
    await ready
    return request(id, method, params)
  }
  return {
    request: rpc,
    call(id: number, name: string, args: object, key?: string) {
      return rpc(id, 'tools/call', {
        name,
        arguments: args,
        ...(key ? { _meta: { 'cutroom/operationId': key } } : {}),
      })
    },
    cancel(id: number) {
      send({ method: 'notifications/cancelled', params: { requestId: id } })
    },
    close() {
      child.stdin.end()
      child.kill()
    },
  }
}
