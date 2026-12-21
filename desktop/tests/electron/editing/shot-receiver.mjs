// Local-only, deterministic test double for the desktop IPC/stream-json contract.
// No provider, network, credentials, skill access or editing privileges are needed.
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
import { createInterface } from 'node:readline'
const root = process.env.CUTROOM_SHOT_TEST_ROOT
if (!root || !fileURLToPath(import.meta.url).startsWith(root + '/'))
  process.exit(2)
const send = (payload) => process.stdout.write(JSON.stringify(payload) + '\n')
const args = process.argv.slice(2)
if (args.includes('--version')) {
  console.log('1.0.0 (test fixture)')
} else if (args[0] === 'auth' && args[1] === 'status') {
  fs.writeFileSync(root + '/test-started', 'local')
  send({
    loggedIn: true,
    authMethod: 'isolated fixture',
    email: 'fixture@localhost.invalid',
  })
} else if (args.includes('--print')) {
  const session_id = '7251476a-85c0-44e8-a66c-670d98c00dfa'
  createInterface({ input: process.stdin }).on('line', (line) => {
    const msg = JSON.parse(line)
    if (msg.type === 'control_request') {
      send({
        type: 'control_response',
        response: {
          subtype: 'success',
          request_id: msg.request_id,
          response: { models: [{ value: 'sonnet', displayName: '本地验收' }] },
        },
      })
    }
    if (msg.type !== 'user') return
    const content = msg.message.content
    const text = typeof content === 'string' ? content : JSON.stringify(content)
    // Preserve only reference lines immediately preceding a known test utterance.
    // A resumed conversation can also contain the text of earlier turns.
    const cases = [
      ['received', '用这个镜头展示我的产品'],
      ['combined', '先比较两个同分模型的价格，再展示预算取舍'],
      ['plain', '这次只听旁白'],
    ]
    const [key, phrase] = cases.sort(
      (a, b) => text.lastIndexOf(b[1]) - text.lastIndexOf(a[1]),
    )[0]
    const pos = text.lastIndexOf(phrase)
    const prefix = text.slice(0, Math.max(0, pos)).trimEnd()
    const style = prefix.match(/\[Motion references [^\n]{1,1600}\]$/)?.[0]
    const shot = prefix
      .slice(0, prefix.length - (style?.length ?? 0))
      .trimEnd()
      .match(/\[Shot reference [^\]]{1,1500}\]$/)?.[0]
    const reference = [shot, style].filter(Boolean).join('\n')
    fs.writeFileSync(
      root + '/test-' + key + '.json',
      JSON.stringify({
        reference,
        utterance: pos >= 0,
        media: /CAM\d\d\.(?:mp4|jpg)/i.test(text),
      }),
    )
    const reply = '已收到测试引用。'
    send({ type: 'system', subtype: 'init', session_id })
    send({
      type: 'assistant',
      session_id,
      message: { role: 'assistant', content: [{ type: 'text', text: reply }] },
    })
    send({
      type: 'result',
      session_id,
      subtype: 'success',
      result: reply,
      is_error: false,
      usage: { input_tokens: 100, output_tokens: 12 },
    })
  })
}
