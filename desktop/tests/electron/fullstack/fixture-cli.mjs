// The CLI is scripted. Its scoped stdio connection and all project operations
// use the real desktop host. No account, remote API, or home profile is used.
import { createInterface } from 'node:readline'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import assert from 'node:assert/strict'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js'

const home = process.env.HOME
const url = readFileSync(join(home, 'test-model-url'), 'utf8')
assert.match(url, /^http:\/\/127\.0\.0\.1:\d+\/v1$/)
const args = process.argv.slice(2)
const send = (o) => console.log(JSON.stringify(o))
const resume = args.indexOf('--resume')
const session_id = resume < 0 ? randomUUID() : args[resume + 1]

async function turn(content) {
  const config = args.indexOf('--mcp-config')
  assert.ok(config >= 0)
  const launch = JSON.parse(readFileSync(args[config + 1], 'utf8')).mcpServers
    .cutroom
  const client = new Client({ name: 'cutroom-electron-test', version: '1.0.0' })
  await client.connect(new StdioClientTransport(launch))
  try {
    const { tools } = await client.listTools()
    const messages = [{ role: 'user', content }]
    for (let i = 0; i < 150; i++) {
      const response = await fetch(url + '/chat/completions', {
        method: 'POST',
        redirect: 'error',
        headers: {
          'content-type': 'application/json',
          accept: 'application/json',
        },
        body: JSON.stringify({
          messages,
          tools: tools.map(({ name }) => ({ function: { name } })),
        }),
      })
      assert.ok(response.ok)
      const reply = await response.json()
      if ('text' in reply) return reply.text
      for (const { name, args } of reply.tools) {
        const result = await client.callTool({ name, arguments: args })
        const text = result.content
          .filter((c) => c.type === 'text')
          .map((c) => c.text)
          .join('\n')
        if (result.isError) throw Error(name + ': ' + text.slice(0, 400))
        const images = result.content.filter((c) => c.type === 'image')
        messages.push({
          role: 'tool',
          content: images.length
            ? [
                { type: 'text', text },
                ...images.map((c) => ({
                  type: 'image_url',
                  image_url: {
                    url: 'data:' + c.mimeType + ';base64,' + c.data,
                  },
                })),
              ]
            : text,
        })
      }
    }
    throw Error('Fixture exceeded step limit')
  } finally {
    await client.close()
  }
}

if (args.includes('--version')) {
  console.log('1.0.0 (test fixture)')
} else if (args[0] === 'auth' && args[1] === 'status') {
  send({
    loggedIn: true,
    authMethod: 'isolated fixture',
    email: 'fixture@localhost.invalid',
  })
} else if (args.includes('--print')) {
  for await (const line of createInterface({ input: process.stdin })) {
    const request = JSON.parse(line)
    if (request.type === 'control_request') {
      send({
        type: 'control_response',
        response: {
          subtype: 'success',
          request_id: request.request_id,
          response: {
            models: [{ value: 'sonnet', displayName: 'Local test' }],
          },
        },
      })
    }
    if (request.type !== 'user') continue
    send({ type: 'system', subtype: 'init', session_id })
    try {
      const text = await turn(request.message.content)
      send({
        type: 'assistant',
        session_id,
        message: { role: 'assistant', content: [{ type: 'text', text }] },
      })
      send({
        type: 'result',
        session_id,
        subtype: 'success',
        result: text,
        is_error: false,
        usage: { input_tokens: 100, output_tokens: 12 },
      })
    } catch (error) {
      writeFileSync(
        join(home, 'test-cli-error'),
        String(error.stack).slice(0, 960),
      )
      send({
        type: 'result',
        session_id,
        subtype: 'error_during_execution',
        is_error: true,
        result: 'Local test driver failed',
      })
    }
  }
}
